import Foundation
import Observation

/// A recording survives suspension and stays on the Watch until the Mac accepts it.
@MainActor
@Observable
final class WatchOutbox {
    struct Pending: Codable {
        let clip: WatchVoiceClip
        let sentAt: Date
        var error: String?
        var handedOff: Bool?
    }

    private static let defaultsKey = "watchVoiceOutbox"
    private let directory = URL.applicationSupportDirectory.appending(path: "VoiceReplies", directoryHint: .isDirectory)
    private(set) var lastSent: WatchSessionReference?
    private(set) var pending: [WatchSessionReference: Pending] = [:]

    init() {
        guard let data = UserDefaults.standard.data(forKey: Self.defaultsKey),
              let saved = try? PropertyListDecoder().decode([WatchSessionReference: Pending].self, from: data)
        else { return }
        pending = saved.filter { FileManager.default.fileExists(atPath: file(for: $0.value.clip).path) }
    }

    func save(_ recording: URL, to session: WatchSessionReference) throws -> WatchVoiceClip {
        let clip = WatchVoiceClip(id: UUID(), attempt: UUID(), session: session)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        try FileManager.default.moveItem(at: recording, to: file(for: clip))
        if lastSent == session { lastSent = nil }
        pending[session] = Pending(clip: clip, sentAt: .now)
        persist()
        return clip
    }

    func file(for clip: WatchVoiceClip) -> URL {
        directory.appending(path: clip.id.uuidString + ".m4a")
    }

    func retry(_ entry: Pending) -> WatchVoiceClip {
        let clip = WatchVoiceClip(id: entry.clip.id, attempt: UUID(), session: entry.clip.session)
        pending[clip.session] = Pending(clip: clip, sentAt: .now)
        persist()
        return clip
    }

    func markHandedOff(_ clip: WatchVoiceClip) {
        pending[clip.session]?.handedOff = true
        persist()
    }

    func receive(_ result: WatchVoiceClip.Result) {
        guard let entry = pending.values.first(where: { $0.clip.id == result.id }) else { return }
        let session = entry.clip.session
        if let error = result.error {
            guard entry.clip.attempt == result.attempt else { return }
            pending[session]?.error = error
            persist()
        } else {
            lastSent = session
            discard(entry)
        }
    }

    func discard(_ entry: Pending) {
        pending.removeValue(forKey: entry.clip.session)
        persist()
        try? FileManager.default.removeItem(at: file(for: entry.clip))
    }

    private func persist() {
        guard let data = try? PropertyListEncoder().encode(pending) else { return }
        UserDefaults.standard.set(data, forKey: Self.defaultsKey)
    }
}
