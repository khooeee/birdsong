import Foundation
import Observation
import WatchConnectivity

@MainActor
@Observable
final class WatchPhoneConnection: NSObject, WCSessionDelegate {
    static let shared = WatchPhoneConnection()

    private(set) var reachable = false
    var openedSession: WatchSessionReference?
    var replyRevision = 0
    let outbox = WatchOutbox()

    func start() {
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func fetch(_ request: WatchRequest) async throws -> WatchSnapshot {
        guard WCSession.default.isReachable else {
            throw WatchConnectionError(message: "Bring your paired iPhone within reach.")
        }
        let data = try PropertyListEncoder().encode(request)
        let reply: Data = try await withCheckedThrowingContinuation { continuation in
            WCSession.default.sendMessageData(data) { response in
                continuation.resume(returning: response)
            } errorHandler: { error in
                continuation.resume(throwing: error)
            }
        }
        let snapshot = try PropertyListDecoder().decode(WatchSnapshot.self, from: reply)
        if case .failure(let message) = snapshot { throw WatchConnectionError(message: message) }
        return snapshot
    }

    func send(_ source: URL, to reference: WatchSessionReference) throws {
        let clip = try outbox.save(source, to: reference)
        transfer(clip)
    }

    func retry(_ pending: WatchOutbox.Pending) {
        guard !WCSession.default.outstandingFileTransfers.contains(where: {
            Self.clip(in: $0.file)?.id == pending.clip.id
        }) else { return }
        transfer(outbox.retry(pending))
    }

    private func transfer(_ clip: WatchVoiceClip) {
        guard WCSession.default.activationState == .activated else { return }
        let url = outbox.file(for: clip)
        do {
            let metadata = try PropertyListEncoder().encode(clip)
            WCSession.default.transferFile(url, metadata: [WatchVoiceClip.metadataKey: metadata])
            outbox.markHandedOff(clip)
        } catch {
            outbox.receive(clip.result(error: error.localizedDescription))
        }
    }

    nonisolated func session(
        _ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: (any Error)?
    ) {
        Task { @MainActor in
            self.updateReachability()
            // Finish queueing any clip created before the session activated.
            guard state == .activated else { return }
            for pending in self.outbox.pending.values where pending.handedOff != true && pending.error == nil {
                self.retry(pending)
            }
        }
    }

    nonisolated func sessionReachabilityDidChange(_ session: WCSession) {
        Task { @MainActor in self.updateReachability() }
    }

    private func updateReachability() {
        reachable = WCSession.default.isReachable
    }

    nonisolated func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any]) {
        guard let data = userInfo[WatchVoiceClip.Result.metadataKey] as? Data,
              let result = try? PropertyListDecoder().decode(WatchVoiceClip.Result.self, from: data)
        else { return }

        Task { @MainActor in
            self.outbox.receive(result)
            if result.error == nil { self.replyRevision += 1 }
        }
    }

    nonisolated func session(_ session: WCSession, didFinish transfer: WCSessionFileTransfer, error: (any Error)?) {
        guard let clip = Self.clip(in: transfer.file), let error else { return }
        let result = clip.result(error: error.localizedDescription)
        Task { @MainActor in self.outbox.receive(result) }
    }

    nonisolated private static func clip(in file: WCSessionFile) -> WatchVoiceClip? {
        guard let data = file.metadata?[WatchVoiceClip.metadataKey] as? Data else { return nil }
        return try? PropertyListDecoder().decode(WatchVoiceClip.self, from: data)
    }
}

private struct WatchConnectionError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
}
