import Foundation

/// The session voice on this phone is on, for its rail badge. Reports the rows to re-badge when voice starts, stops or
/// moves; activity changes don't reach the rail.
@MainActor
final class VoicedSessionTracker: NSObject {
    private(set) var sessionId: String?
    private let voice: VoiceController
    private let onMove: (_ rows: [String]) -> Void

    init(voice: VoiceController, onMove: @escaping (_ rows: [String]) -> Void) {
        self.voice = voice
        self.onMove = onMove
        super.init()
        sessionId = current()
        NotificationCenter.default.addObserver(self, selector: #selector(voiceChanged), name: VoiceController.didChange, object: voice)
    }

    @objc private func voiceChanged() {
        let next = current()
        guard next != sessionId else { return }
        let rows = [sessionId, next].compactMap { $0 }
        sessionId = next
        onMove(rows)
    }

    private func current() -> String? {
        voice.state == .off ? nil : voice.sessionId
    }
}
