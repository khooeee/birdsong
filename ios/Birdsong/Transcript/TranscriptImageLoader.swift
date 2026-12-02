import UIKit

/// Fetches saved transcript images from the Mac, cached in memory by server and image name.
@MainActor
final class TranscriptImageLoader {
    static let shared = TranscriptImageLoader()

    private var cache: [String: UIImage] = [:]
    private var inFlight: [String: Task<UIImage?, Never>] = [:]

    private init() {}

    /// The image for `name`, or nil when it can't be fetched or decoded. Concurrent calls share one fetch.
    func image(name: String, client: BirdsongClient) async -> UIImage? {
        let key = client.config.baseURL.absoluteString + "/" + name
        if let cached = cache[key] { return cached }
        if let task = inFlight[key] { return await task.value }
        let task = Task { [weak self] () -> UIImage? in
            defer { self?.inFlight[key] = nil }
            guard let data = try? await client.imageData(name: name), let image = UIImage(data: data) else { return nil }
            self?.cache[key] = image
            return image
        }
        inFlight[key] = task
        return await task.value
    }
}
