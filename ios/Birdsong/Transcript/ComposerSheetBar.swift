import UIKit

/// A gray bar above the composer, compact enough to leave room for the approval card and keyboard. It opens a sheet the
/// transcript keeps live, and is hidden while there is nothing to open.
class ComposerSheetBar: UIButton {
    weak var presenter: TranscriptViewController?

    init() {
        super.init(frame: .zero)
        isHidden = true
        configuration = .gray()
        configuration?.image = UIImage(systemName: "chevron.up")
        configuration?.imagePlacement = .trailing
        configuration?.imagePadding = 8
        configuration?.titleLineBreakMode = .byTruncatingTail
        configuration?.subtitleLineBreakMode = .byTruncatingTail
        contentHorizontalAlignment = .fill
        addAction(UIAction { [weak self] _ in self?.showSheet() }, for: .primaryActionTriggered)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// The sheet's screen, or nil when there is nothing to show. Subclasses override it.
    func makeSheet(from presenter: TranscriptViewController) -> UIViewController? { nil }

    private func showSheet() {
        guard let presenter, let sheet = makeSheet(from: presenter) else { return }
        let navigation = UINavigationController(rootViewController: sheet)
        navigation.sheetPresentationController?.detents = [.medium(), .large()]
        navigation.sheetPresentationController?.prefersEdgeAttachedInCompactHeight = true
        presenter.present(navigation, animated: true)
    }
}
