import ImageIO
import UIKit
import UniformTypeIdentifiers

/// An image encoded to send with a prompt. Its long edge fits `maxEdge`: agents scale images down further anyway,
/// so a full-size photo would only slow the upload.
struct PromptImage: Sendable {
    struct Unreadable: LocalizedError {
        var errorDescription: String? { "Couldn't read the image." }
    }

    let data: Data
    let mimeType: String

    private static let maxEdge: CGFloat = 2048

    /// Decodes picked image data (HEIC, JPEG, PNG…) straight to the smaller size, upright.
    init(data source: Data, png: Bool) throws {
        let thumbnail: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: Self.maxEdge,
        ]
        guard let imageSource = CGImageSourceCreateWithData(source as CFData, nil),
              let image = CGImageSourceCreateThumbnailAtIndex(imageSource, 0, thumbnail as CFDictionary)
        else { throw Unreadable() }
        try self.init(image: UIImage(cgImage: image), png: png)
    }

    /// PNG stays lossless, so screenshots keep crisp text; anything else goes as JPEG.
    init(image: UIImage, png: Bool) throws {
        let upright = Self.fitted(image)
        guard let data = png ? upright.pngData() : upright.jpegData(compressionQuality: 0.85) else { throw Unreadable() }
        self.data = data
        mimeType = png ? "image/png" : "image/jpeg"
    }

    /// Shrunk to fit `maxEdge` and drawn upright, so the Mac never has to honor an orientation flag.
    private static func fitted(_ image: UIImage) -> UIImage {
        let pixels = CGSize(width: image.size.width * image.scale, height: image.size.height * image.scale)
        let ratio = min(1, maxEdge / max(pixels.width, pixels.height))
        guard ratio < 1 || image.imageOrientation != .up else { return image }
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let size = CGSize(width: (pixels.width * ratio).rounded(), height: (pixels.height * ratio).rounded())
        return UIGraphicsImageRenderer(size: size, format: format).image { _ in
            image.draw(in: CGRect(origin: .zero, size: size))
        }
    }
}

extension PromptImage {
    /// Screenshots arrive as PNG and stay PNG, keeping text crisp; photos (often HEIC) become JPEG.
    /// Decoding and encoding a big photo takes a moment, so that runs off the main thread.
    @MainActor
    static func load(from provider: NSItemProvider) async throws -> PromptImage {
        let png = provider.hasItemConformingToTypeIdentifier(UTType.png.identifier)
        let data: Data = try await withCheckedThrowingContinuation { continuation in
            _ = provider.loadDataRepresentation(for: png ? .png : .image) { data, error in
                if let data { continuation.resume(returning: data) } else { continuation.resume(throwing: error ?? Unreadable()) }
            }
        }
        return try await Task.detached { try PromptImage(data: data, png: png) }.value
    }

    /// The Mac's reply to an upload: where it saved the image, to put in the prompt for the agent to read.
    struct Uploaded: Decodable {
        let path: String
    }

    func uploadRequest(_ config: ServerConfig, sessionId: String) -> URLRequest {
        var request = config.request(["sessions", sessionId, "images"], method: "POST")
        request.setValue(mimeType, forHTTPHeaderField: "Content-Type")
        request.httpBody = data
        return request
    }
}
