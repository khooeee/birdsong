import UIKit
import UniformTypeIdentifiers

/// What another app shared: a link, some text and up to five screenshots or photos.
struct SharedItems: Sendable {
    struct Link: Sendable {
        let url: URL
        /// The page title, when the app sends one.
        let title: String?
    }

    var link: Link?
    var text: String?
    var images: [PromptImage] = []

    /// As many images as the composer's photo picker takes.
    static let maxImages = 5

    var isEmpty: Bool { link == nil && text == nil && images.isEmpty }

    /// Reads the share sheet's items. Anything unreadable is skipped, so one bad attachment doesn't block the rest.
    @MainActor
    static func load(from items: [NSExtensionItem]) async -> SharedItems {
        var shared = SharedItems()
        for item in items {
            let title = (item.attributedContentText ?? item.attributedTitle)?.string.trimmed
            for provider in item.attachments ?? [] {
                await shared.add(provider, title: title)
            }
        }
        // Some apps send a page as both its address and the same address in plain text.
        if shared.text == shared.link?.url.absoluteString { shared.text = nil }
        return shared
    }

    @MainActor
    private mutating func add(_ provider: NSItemProvider, title: String?) async {
        if provider.hasItemConformingToTypeIdentifier(UTType.image.identifier) {
            guard images.count < Self.maxImages, let image = try? await Self.loadImage(provider) else { return }
            images.append(image)
        } else if provider.hasItemConformingToTypeIdentifier(UTType.url.identifier) {
            guard link == nil, let url = await Self.loadObject(provider, as: URL.self), !url.isFileURL else { return }
            link = Link(url: url, title: title.flatMap { $0 == url.absoluteString ? nil : $0 })
        } else if provider.hasItemConformingToTypeIdentifier(UTType.plainText.identifier) {
            guard let string = await Self.loadObject(provider, as: String.self)?.trimmed else { return }
            // Some apps share a page as its address in plain text.
            if link == nil, let url = URL(string: string), ["http", "https"].contains(url.scheme?.lowercased()) {
                link = Link(url: url, title: nil)
            } else if text == nil {
                text = string
            }
        }
    }

    @MainActor
    private static func loadObject<T: _ObjectiveCBridgeable>(_ provider: NSItemProvider, as type: T.Type) async -> T?
    where T._ObjectiveCType: NSItemProviderReading, T: Sendable {
        await withCheckedContinuation { continuation in
            _ = provider.loadObject(ofClass: type) { object, _ in continuation.resume(returning: object) }
        }
    }

    /// Screenshots arrive as PNG and stay PNG, keeping text crisp; photos become JPEG. Shrunk off the main thread.
    @MainActor
    private static func loadImage(_ provider: NSItemProvider) async throws -> PromptImage {
        let png = provider.hasItemConformingToTypeIdentifier(UTType.png.identifier)
        let data: Data = try await withCheckedThrowingContinuation { continuation in
            _ = provider.loadDataRepresentation(for: png ? .png : .image) { data, error in
                if let data { continuation.resume(returning: data) } else { continuation.resume(throwing: error ?? PromptImage.Unreadable()) }
            }
        }
        return try await Task.detached { try PromptImage(data: data, png: png) }.value
    }
}
