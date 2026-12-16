import UIKit

/// Floats over the end of the transcript while the reader is far above it; a dot marks messages that arrived since.
final class JumpToBottomButton: UIButton {
    private let dot = UIView()

    init(onJump: @escaping () -> Void) {
        super.init(frame: .zero)
        var config = UIButton.Configuration.filled()
        config.baseBackgroundColor = UIColor(resource: .raised)
        config.baseForegroundColor = .label
        config.image = UIImage(systemName: "arrow.down", withConfiguration: UIImage.SymbolConfiguration(weight: .semibold))
        config.cornerStyle = .capsule
        config.background.strokeColor = UIColor(resource: .border)
        config.background.strokeWidth = 1
        configuration = config
        addAction(UIAction { _ in onJump() }, for: .primaryActionTriggered)
        accessibilityLabel = "Jump to Bottom"
        isHidden = true

        dot.backgroundColor = UIColor(resource: .unread)
        dot.layer.cornerRadius = 5
        dot.isUserInteractionEnabled = false
        dot.isHidden = true
        dot.translatesAutoresizingMaskIntoConstraints = false
        addSubview(dot)
        NSLayoutConstraint.activate([
            widthAnchor.constraint(equalToConstant: 38),
            heightAnchor.constraint(equalToConstant: 38),
            dot.widthAnchor.constraint(equalToConstant: 10),
            dot.heightAnchor.constraint(equalToConstant: 10),
            dot.topAnchor.constraint(equalTo: topAnchor),
            dot.trailingAnchor.constraint(equalTo: trailingAnchor),
        ])
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func install(in view: UIView, above composer: UIView) {
        translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(self)
        NSLayoutConstraint.activate([
            centerXAnchor.constraint(equalTo: view.centerXAnchor),
            bottomAnchor.constraint(equalTo: composer.topAnchor, constant: -8),
        ])
    }

    func show(_ visible: Bool, hasNew: Bool) {
        if isHidden == visible { isHidden = !visible }
        guard dot.isHidden == hasNew else { return }
        dot.isHidden = !hasNew
        accessibilityValue = hasNew ? "New messages" : nil
        bringSubviewToFront(dot)
    }
}
