import UIKit

/// The Messages, Thoughts and Tools buttons under the search box, with how many matches each has.
final class FindTypeButtonsView: UIStackView {
    var onToggle: ((FindHitType) -> Void)?
    private var buttons: [FindHitType: UIButton] = [:]

    init() {
        super.init(frame: .zero)
        spacing = 8
        isLayoutMarginsRelativeArrangement = true
        directionalLayoutMargins = NSDirectionalEdgeInsets(top: 0, leading: 8, bottom: 4, trailing: 8)
        for type in FindHitType.allCases {
            let button = UIButton(primaryAction: UIAction { [weak self] _ in self?.onToggle?(type) })
            buttons[type] = button
            addArrangedSubview(button)
        }
        let spacer = UIView()
        spacer.setContentHuggingPriority(.init(1), for: .horizontal)
        addArrangedSubview(spacer)
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// Pass nil counts while there are no results to count.
    func show(_ types: ShownFindTypes, counts: [FindHitType: Int]?) {
        for (type, button) in buttons {
            let on = types.contains(type)
            var config: UIButton.Configuration = on ? .tinted() : .gray()
            config.title = counts.map { "\(type.label) \($0[type, default: 0].formatted())" } ?? type.label
            config.buttonSize = .small
            config.cornerStyle = .capsule
            config.titleLineBreakMode = .byTruncatingTail
            button.configuration = config
            button.accessibilityTraits = on ? [.button, .selected] : .button
        }
    }
}
