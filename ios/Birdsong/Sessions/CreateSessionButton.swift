import UIKit

/// New Session's Create button, with an arrow that opens a menu holding Create as Todo. Holding Create opens the same
/// menu. iOS has no split button, so this draws a prominent bar button with two halves.
final class CreateSessionButton: UIView {
    var title = "Create" {
        didSet { createButton.configuration?.title = title }
    }
    var isEnabled = true {
        didSet { if isEnabled != oldValue { updateEnabled() } }
    }
    /// Shows the arrow and the menu.
    var offersTodo = true {
        didSet { if offersTodo != oldValue { updateMenu() } }
    }
    /// Greys out Create as Todo while off.
    var isTodoEnabled = true {
        didSet { if isTodoEnabled != oldValue { updateMenu() } }
    }
    private let onCreateTodo: () -> Void
    private let createButton: UIButton
    private let arrowButton = UIButton(configuration: .plain())
    private let divider = UIView()
    private let background = UIVisualEffectView()

    init(onCreate: @escaping () -> Void, onCreateTodo: @escaping () -> Void) {
        self.onCreateTodo = onCreateTodo
        createButton = UIButton(configuration: .plain(), primaryAction: UIAction { _ in onCreate() })
        super.init(frame: .zero)
        setUpButtons()
        setUpLayout()
        updateEnabled()
        updateMenu()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// The button as a bar item, without the bar's own glass behind it.
    func barButtonItem() -> UIBarButtonItem {
        let item = UIBarButtonItem(customView: self)
        item.hidesSharedBackground = true
        return item
    }

    private func setUpButtons() {
        createButton.configuration?.title = title
        createButton.configuration?.titleTextAttributesTransformer = .init { attributes in
            var attributes = attributes
            attributes.font = .preferredFont(forTextStyle: .headline)
            return attributes
        }
        createButton.configuration?.titleLineBreakMode = .byTruncatingTail
        arrowButton.configuration?.image = UIImage(systemName: "chevron.down")
        arrowButton.configuration?.preferredSymbolConfigurationForImage = .init(textStyle: .footnote, scale: .medium)
        arrowButton.configuration?.contentInsets = .init(top: 0, leading: 10, bottom: 0, trailing: 14)
        arrowButton.showsMenuAsPrimaryAction = true
        arrowButton.accessibilityLabel = "More ways to create"
        // Bar buttons keep their size at the large text sizes.
        maximumContentSizeCategory = .large
    }

    private func setUpLayout() {
        background.cornerConfiguration = .capsule()
        divider.backgroundColor = .white.withAlphaComponent(0.35)
        let row = UIStackView(arrangedSubviews: [createButton, divider, arrowButton])
        row.alignment = .center
        for view in [background, row] {
            view.translatesAutoresizingMaskIntoConstraints = false
        }
        addSubview(background)
        background.contentView.addSubview(row)
        NSLayoutConstraint.activate(background.edgeConstraints(to: self))
        NSLayoutConstraint.activate(row.edgeConstraints(to: background.contentView))
        NSLayoutConstraint.activate([
            heightAnchor.constraint(equalToConstant: 44),
            createButton.heightAnchor.constraint(equalTo: row.heightAnchor),
            arrowButton.heightAnchor.constraint(equalTo: row.heightAnchor),
            divider.widthAnchor.constraint(equalToConstant: 1),
            divider.heightAnchor.constraint(equalToConstant: 20),
        ])
    }

    private func updateEnabled() {
        createButton.isEnabled = isEnabled
        arrowButton.isEnabled = isEnabled
        let glass = UIGlassEffect(style: .regular)
        glass.isInteractive = isEnabled
        // White text needs the deeper light-mode terracotta to stay legible in dark too.
        glass.tintColor = isEnabled
            ? UIColor(resource: .accent).resolvedColor(with: UITraitCollection(userInterfaceStyle: .light))
            : nil
        background.effect = glass
        for button in [createButton, arrowButton] {
            button.configuration?.baseForegroundColor = isEnabled ? .white : .tertiaryLabel
        }
    }

    private func updateMenu() {
        let todo = UIAction(title: "Create as Todo", attributes: isTodoEnabled ? [] : .disabled) { [weak self] _ in
            self?.onCreateTodo()
        }
        let menu = offersTodo ? UIMenu(children: [todo]) : nil
        createButton.menu = menu
        arrowButton.menu = menu
        arrowButton.isHidden = !offersTodo
        divider.isHidden = !offersTodo
        createButton.configuration?.contentInsets = .init(top: 0, leading: 16, bottom: 0, trailing: offersTodo ? 10 : 16)
    }
}
