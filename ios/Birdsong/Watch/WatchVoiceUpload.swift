import Foundation
import Synchronization

/// The system can finish the upload after the iPhone app is suspended and wake it for the result.
@MainActor
final class WatchVoiceUpload: NSObject, URLSessionDataDelegate {
    static let shared = WatchVoiceUpload()
    static let identifier = "com.khooeee.birdsong.watch-voice"

    private struct Job: Codable, Sendable {
        let clip: WatchVoiceClip
        let fileName: String
    }

    private let responseBodies = Mutex<[Int: Data]>([:])
    private var backgroundCompletion: (() -> Void)?
    private lazy var session: URLSession = {
        let config = URLSessionConfiguration.background(withIdentifier: Self.identifier)
        config.timeoutIntervalForResource = 60
        return URLSession(configuration: config, delegate: self, delegateQueue: nil)
    }()

    nonisolated private static var directory: URL {
        URL.applicationSupportDirectory.appending(path: "WatchVoice", directoryHint: .isDirectory)
    }

    nonisolated static func stage(_ source: URL) throws -> URL {
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        let target = directory.appending(path: UUID().uuidString + ".m4a")
        try FileManager.default.moveItem(at: source, to: target)
        return target
    }

    func start(_ clip: WatchVoiceClip, file: URL) {
        do {
            // Use the Mac that supplied the session, even if the iPhone switched to another one.
            let config = try PhoneWatchSnapshots.configFor(clip.session.server)
            let query = [
                URLQueryItem(name: "sessionId", value: clip.session.id),
                URLQueryItem(name: "messageId", value: clip.id.uuidString)
            ]
            var request = config.request(["voice", "message"], query: query, method: "POST")
            request.setValue("audio/mp4", forHTTPHeaderField: "Content-Type")
            let job = Job(clip: clip, fileName: file.lastPathComponent)
            let description = try JSONEncoder().encode(job)
            let task = session.uploadTask(with: request, fromFile: file)
            task.taskDescription = String(decoding: description, as: UTF8.self)
            task.resume()
        } catch {
            try? FileManager.default.removeItem(at: file)
            PhoneWatchRelay.shared.publish(clip.result(error: error.localizedDescription))
        }
    }

    func reconnect(completion: @escaping () -> Void) {
        backgroundCompletion = completion
        _ = session
    }

    nonisolated func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
        responseBodies.withLock { bodies in
            let count = bodies[dataTask.taskIdentifier]?.count ?? 0
            let remaining = max(0, 8_192 - count)
            bodies[dataTask.taskIdentifier, default: Data()].append(contentsOf: data.prefix(remaining))
        }
    }

    nonisolated func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: (any Error)?) {
        let body = responseBodies.withLock { $0.removeValue(forKey: task.taskIdentifier) } ?? Data()
        guard let description = task.taskDescription,
              let job = try? JSONDecoder().decode(Job.self, from: Data(description.utf8))
        else { return }

        let status = (task.response as? HTTPURLResponse)?.statusCode ?? 0
        let message = error?.localizedDescription ??
            ((200..<300).contains(status) ? nil : ServerError(status: status, body: body).localizedDescription)
        try? FileManager.default.removeItem(at: Self.directory.appending(path: job.fileName))
        DispatchQueue.main.async {
            PhoneWatchRelay.shared.publish(job.clip.result(error: message))
        }
    }

    nonisolated func urlSessionDidFinishEvents(forBackgroundURLSession session: URLSession) {
        DispatchQueue.main.async {
            let completion = self.backgroundCompletion
            self.backgroundCompletion = nil
            completion?()
        }
    }
}
