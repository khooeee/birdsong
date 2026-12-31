import UIKit

/// Gets diagrams drawn by the Mac, kept in memory by server, source, theme and sharpness.
@MainActor
final class DiagramLoader {
    /// A decoded drawing and its size in points at normal zoom.
    final class Drawing {
        let image: UIImage
        let size: CGSize

        init(image: UIImage, size: CGSize) {
            self.image = image
            self.size = size
        }
    }

    /// What to draw. Large scales come back as sharp as this device can show.
    struct Request: Hashable {
        let source: String
        let dark: Bool
        let scale: Double
    }

    static let shared = DiagramLoader()

    private let cache = NSCache<NSString, Drawing>()

    private init() {
        cache.totalCostLimit = 128 * 1024 * 1024
    }

    func cached(_ request: Request, client: BirdsongClient) -> Drawing? {
        cache.object(forKey: key(request, client))
    }

    /// Waits for the Mac when it can't be reached, trying again until cancelled. Nil when it can't draw this diagram.
    func drawing(_ request: Request, client: BirdsongClient) async -> Drawing? {
        while !Task.isCancelled {
            if let cached = cached(request, client: client) { return cached }
            do {
                let reply = try await client.diagram(request.source, dark: request.dark, scale: request.scale)
                guard let image = await UIImage(data: reply.png)?.byPreparingForDisplay() else { return nil }
                let drawing = Drawing(image: image, size: CGSize(width: reply.width, height: reply.height))
                let pixels = image.size.width * image.scale * image.size.height * image.scale
                cache.setObject(drawing, forKey: key(request, client), cost: Int(pixels) * 4)
                return drawing
            } catch let error as ServerError where (400..<500).contains(error.status) {
                return nil
            } catch is DecodingError {
                return nil
            } catch {
                try? await Task.sleep(for: .seconds(5))
            }
        }
        return nil
    }

    private func key(_ request: Request, _ client: BirdsongClient) -> NSString {
        "\(client.config.baseURL.absoluteString) \(request.dark) \(request.scale) \(request.source)" as NSString
    }
}
