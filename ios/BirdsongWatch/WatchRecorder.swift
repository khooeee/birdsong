import AVFAudio
import Foundation
import Observation

@MainActor
@Observable
final class WatchRecorder: NSObject, AVAudioRecorderDelegate {
    private(set) var startedAt: Date?
    private(set) var endedAt: Date?
    var error: String?

    private var recorder: AVAudioRecorder?
    private var file: URL?

    func start() async {
        error = nil
        guard await AVAudioApplication.requestRecordPermission() else {
            error = "Allow Birdsong to use the microphone in Settings."
            return
        }
        guard !Task.isCancelled else { return }
        do {
            let audio = AVAudioSession.sharedInstance()
            try audio.setCategory(.record)
            try audio.setActive(true)
            let url = URL.temporaryDirectory.appending(path: UUID().uuidString + ".m4a")
            file = url
            let recorder = try AVAudioRecorder(url: url, settings: [
                AVFormatIDKey: Int(kAudioFormatMPEG4AAC),
                AVSampleRateKey: 16_000,
                AVNumberOfChannelsKey: 1,
                AVEncoderBitRateKey: 32_000
            ])
            recorder.delegate = self
            self.recorder = recorder
            guard recorder.record(forDuration: 60) else {
                cancel()
                error = "Recording couldn’t start."
                return
            }
            startedAt = .now
        } catch {
            cancel()
            self.error = error.localizedDescription
        }
    }

    func send(_ submit: (URL) throws -> Void) {
        guard let file else { return }
        stopRecording()
        do {
            try submit(file)
            self.file = nil
            startedAt = nil
            endedAt = nil
            error = nil
        } catch {
            self.error = error.localizedDescription
        }
    }

    func cancel() {
        stopRecording()
        if let file { try? FileManager.default.removeItem(at: file) }
        file = nil
        startedAt = nil
        endedAt = nil
    }

    private func stopRecording() {
        guard recorder != nil || file != nil else { return }
        recorder?.delegate = nil
        recorder?.stop()
        recorder = nil
        if startedAt != nil, endedAt == nil { endedAt = .now }
        try? AVAudioSession.sharedInstance().setActive(false)
    }

    nonisolated func audioRecorderDidFinishRecording(_ recorder: AVAudioRecorder, successfully flag: Bool) {
        let url = recorder.url
        Task { @MainActor in
            guard self.file == url else { return }
            if flag {
                self.stopRecording()
            } else {
                self.cancel()
                self.error = "The recording was interrupted."
            }
        }
    }
}
