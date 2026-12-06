import Foundation
import WatchConnectivity

/// Keeps pairing credentials on the iPhone and forwards snapshots and upload results to its Watch.
@MainActor
final class PhoneWatchRelay: NSObject, WCSessionDelegate {
    static let shared = PhoneWatchRelay()

    private static let resultsKey = "pendingWatchVoiceResults"

    private var results: [WatchVoiceClip.Result] {
        get {
            guard let data = UserDefaults.standard.data(forKey: Self.resultsKey) else { return [] }
            return (try? PropertyListDecoder().decode([WatchVoiceClip.Result].self, from: data)) ?? []
        }
        set {
            let data = try? PropertyListEncoder().encode(newValue)
            UserDefaults.standard.set(data, forKey: Self.resultsKey)
        }
    }

    func start() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func publish(_ result: WatchVoiceClip.Result) {
        results.append(result)
        flushResults()
    }

    private func flushResults() {
        guard WCSession.isSupported(), WCSession.default.activationState == .activated else { return }
        let queued = results
        guard !queued.isEmpty else { return }
        let encoder = PropertyListEncoder()
        for result in queued {
            guard let data = try? encoder.encode(result) else { continue }
            WCSession.default.transferUserInfo([WatchVoiceClip.Result.metadataKey: data])
        }
        results = []
    }

    nonisolated func session(
        _ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: (any Error)?
    ) {
        Task { @MainActor in self.flushResults() }
    }

    nonisolated func sessionDidBecomeInactive(_ session: WCSession) {}

    nonisolated func sessionDidDeactivate(_ session: WCSession) {
        session.activate()
    }

    nonisolated func session(
        _ session: WCSession, didReceiveMessageData data: Data, replyHandler: @escaping (Data) -> Void
    ) {
        let reply = Reply(send: replyHandler)
        Task {
            let snapshot: WatchSnapshot
            do {
                let request = try PropertyListDecoder().decode(WatchRequest.self, from: data)
                snapshot = try await PhoneWatchSnapshots.load(request)
            } catch {
                snapshot = .failure(error.localizedDescription)
            }
            reply.send((try? PropertyListEncoder().encode(snapshot)) ?? Data())
        }
    }

    // Watch Connectivity supplies a reply block for a single asynchronous response.
    private struct Reply: @unchecked Sendable {
        let send: (Data) -> Void
    }

    nonisolated func session(_ session: WCSession, didReceive file: WCSessionFile) {
        guard let data = file.metadata?[WatchVoiceClip.metadataKey] as? Data,
              let clip = try? PropertyListDecoder().decode(WatchVoiceClip.self, from: data)
        else { return }
        do {
            // Watch Connectivity removes its temporary file when this callback returns.
            let saved = try WatchVoiceUpload.stage(file.fileURL)
            Task { @MainActor in WatchVoiceUpload.shared.start(clip, file: saved) }
        } catch {
            let result = clip.result(error: error.localizedDescription)
            Task { @MainActor in self.publish(result) }
        }
    }
}
