import UIKit

/// The Mac's CPU and memory use, above the session list. Tap for which sessions use it. Hidden until there is a reading.
final class SystemLoadButton: UIButton {
    private(set) var load: SystemLoad?

    init() {
        super.init(frame: .zero)
        var config = UIButton.Configuration.plain()
        config.contentInsets = NSDirectionalEdgeInsets(top: 6, leading: 8, bottom: 6, trailing: 8)
        configuration = config
        contentHorizontalAlignment = .leading
        accessibilityHint = "Shows what is using CPU and memory"
        isHidden = true
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func show(_ load: SystemLoad?) {
        self.load = load
        isHidden = load == nil
        guard let load else { return }
        configuration?.attributedTitle = AttributedString(SystemLoadText.make(load, style: .footnote))
        accessibilityLabel = "CPU \(load.cpu.percent) percent, memory \(load.memory.percent) percent"
    }
}
