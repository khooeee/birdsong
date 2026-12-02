import PhotosUI
import UIKit
import UniformTypeIdentifiers

/// The composer's paperclip: pick photos or take one, save them on the Mac, and put their paths there into the
/// prompt, like pasting an image on the desktop.
@MainActor
final class PromptImagePicker: NSObject {
    private let client: BirdsongClient
    private let sessionId: String
    private weak var composer: ComposerView?
    private weak var presenter: UIViewController?
    private static let maxPhotos = 5

    /// Gives `composer` its paperclip menu. The menu holds the picker, so it lives as long as the composer.
    static func install(client: BirdsongClient, sessionId: String, composer: ComposerView, presenter: UIViewController) {
        let picker = PromptImagePicker(client: client, sessionId: sessionId, composer: composer, presenter: presenter)
        composer.attachMenu = picker.menu()
    }

    private init(client: BirdsongClient, sessionId: String, composer: ComposerView, presenter: UIViewController) {
        self.client = client
        self.sessionId = sessionId
        self.composer = composer
        self.presenter = presenter
    }

    private func menu() -> UIMenu {
        var actions = [UIAction(title: "Photo Library", image: UIImage(systemName: "photo.on.rectangle")) { _ in
            self.showLibrary()
        }]
        if UIImagePickerController.isSourceTypeAvailable(.camera) {
            actions.append(UIAction(title: "Take Photo", image: UIImage(systemName: "camera")) { _ in self.showCamera() })
        }
        return UIMenu(children: actions)
    }

    private func showLibrary() {
        var config = PHPickerConfiguration()
        config.filter = .images
        config.selectionLimit = Self.maxPhotos
        config.selection = .ordered
        let picker = PHPickerViewController(configuration: config)
        picker.delegate = self
        presenter?.present(picker, animated: true)
    }

    private func showCamera() {
        let picker = UIImagePickerController()
        picker.sourceType = .camera
        picker.delegate = self
        presenter?.present(picker, animated: true)
    }

    /// Shows progress on the paperclip while `load` runs, uploads in order, then inserts every path at the cursor.
    private func attach(_ load: @escaping () async throws -> [PromptImage]) {
        composer?.isAttaching = true
        Task {
            defer { composer?.isAttaching = false }
            do {
                var paths: [String] = []
                for image in try await load() {
                    paths.append(try await client.uploadImage(image, sessionId: sessionId))
                }
                composer?.insertPaths(paths)
            } catch {
                presenter?.showAlert(title: "Couldn't attach the image", message: error.localizedDescription)
            }
        }
    }

    /// Screenshots arrive as PNG and stay PNG; photos (often HEIC) become JPEG.
    private static func loadData(_ provider: NSItemProvider) async throws -> (Data, png: Bool) {
        let png = provider.hasItemConformingToTypeIdentifier(UTType.png.identifier)
        let data: Data = try await withCheckedThrowingContinuation { continuation in
            _ = provider.loadDataRepresentation(for: png ? .png : .image) { data, error in
                if let data { continuation.resume(returning: data) } else { continuation.resume(throwing: error ?? PromptImage.Unreadable()) }
            }
        }
        return (data, png)
    }
}

extension PromptImagePicker: PHPickerViewControllerDelegate {
    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        guard !results.isEmpty else { return }
        let providers = results.map(\.itemProvider)
        attach {
            var images: [PromptImage] = []
            for provider in providers {
                let (data, png) = try await Self.loadData(provider)
                // Decoding and encoding a big photo takes a moment; keep it off the main thread.
                images.append(try await Task.detached { try PromptImage(data: data, png: png) }.value)
            }
            return images
        }
    }
}

extension PromptImagePicker: UIImagePickerControllerDelegate, UINavigationControllerDelegate {
    func imagePickerController(_ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
        picker.dismiss(animated: true)
        guard let photo = info[.originalImage] as? UIImage else { return }
        attach { [try await Task.detached { try PromptImage(image: photo, png: false) }.value] }
    }

    func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
        picker.dismiss(animated: true)
    }
}
