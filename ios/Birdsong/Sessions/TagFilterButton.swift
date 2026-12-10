import UIKit

/// The rail filter's tag button: a checklist of the tags in use, and how many are checked. Hidden while none are in use.
final class TagFilterButton: UIButton {
    var onChange: (([String]) -> Void)?
    private var tags: [String] = []
    private var checked: [String] = []

    init() {
        super.init(frame: .zero)
        var config = UIButton.Configuration.plain()
        config.preferredSymbolConfigurationForImage = .init(pointSize: 15, weight: .semibold)
        config.imagePadding = 4
        configuration = config
        showsMenuAsPrimaryAction = true
        preferredMenuElementOrder = .fixed
        accessibilityLabel = "Filter by tag"
        refresh()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func show(tags: [String], checked: [String]) {
        guard tags != self.tags || checked != self.checked else { return }
        self.tags = tags
        self.checked = checked
        refresh()
    }

    private func refresh() {
        let on = !checked.isEmpty
        isHidden = tags.isEmpty
        configuration?.image = UIImage(systemName: on ? "tag.fill" : "tag")
        configuration?.title = on ? "\(checked.count)" : nil
        configuration?.background.backgroundColor = on ? .tertiarySystemFill : .clear
        accessibilityValue = on ? "\(checked.count) selected" : nil
        let checklist = checklist()
        menu = checklist
        // Choosing a tag keeps the menu open, so its checkmarks follow.
        contextMenuInteraction?.updateVisibleMenu { _ in checklist }
    }

    private func checklist() -> UIMenu {
        var items: [UIMenuElement] = tags.map { tag in
            UIAction(
                title: tag, attributes: .keepsMenuPresented, state: checked.containsTag(tag) ? .on : .off
            ) { [weak self] _ in self?.toggle(tag) }
        }
        if !checked.isEmpty {
            let clear = UIAction(title: "Clear") { [weak self] _ in self?.onChange?([]) }
            items.append(UIMenu(options: .displayInline, children: [clear]))
        }
        return UIMenu(children: items)
    }

    private func toggle(_ tag: String) {
        let others = checked.filter { $0.lowercased() != tag.lowercased() }
        onChange?(others.count == checked.count ? checked + [tag] : others)
    }
}
