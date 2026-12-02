import SwiftUI
import UIKit

/// Presents `ImageViewerView` fullscreen over `presenter`.
enum ImageViewerPresenter {
    @MainActor
    static func present(names: [String], startIndex: Int, client: BirdsongClient, from presenter: UIViewController) {
        guard !names.isEmpty else { return }
        let start = min(max(startIndex, 0), names.count - 1)
        let view = ImageViewerView(names: names, startIndex: start) { name in
            guard let data = try? await client.imageData(name: name) else { return nil }
            return UIImage(data: data)
        }
        let controller = UIHostingController(rootView: view)
        controller.modalPresentationStyle = .fullScreen
        presenter.present(controller, animated: true)
    }
}
