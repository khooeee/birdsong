import UIKit

/// A "Recent" button that opens a menu of folders on the Mac; hidden while there are none.
final class RecentFoldersButton: UIButton {
    var folders: [String] = [] {
        didSet { update() }
    }
    /// Called with the folder the user picks.
    var onPick: ((String) -> Void)?

    init() {
        super.init(frame: .zero)
        configuration = .gray()
        configuration?.title = "Recent"
        accessibilityLabel = "Recent folders"
        showsMenuAsPrimaryAction = true
        setContentHuggingPriority(.required, for: .horizontal)
        setContentCompressionResistancePriority(.required, for: .horizontal)
        update()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    private func update() {
        menu = UIMenu(children: folders.map { path in
            UIAction(title: path) { [weak self] _ in self?.onPick?(path) }
        })
        isHidden = folders.isEmpty
    }
}
