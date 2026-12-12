import UIKit

final class SnoozeGroupFields: UIStackView {
    private static let lastGroupKey = "lastSnoozeGroup"
    private let field = UITextField.formField(label: "Group Name", placeholder: "Group name")
    private let picker = UIButton(configuration: .gray())
    var onChange: (() -> Void)?

    var group: String? {
        let name = field.text?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        return name.isEmpty ? nil : name
    }

    init(groups: [String]) {
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        field.text = UserDefaults.standard.string(forKey: Self.lastGroupKey) ?? "Review"
        field.addAction(UIAction { [weak self] _ in self?.onChange?() }, for: .editingChanged)

        picker.configuration?.title = "Choose existing…"
        picker.accessibilityLabel = "Existing groups"
        picker.showsMenuAsPrimaryAction = true
        picker.isHidden = groups.isEmpty
        picker.menu = UIMenu(children: groups.map { group in
            UIAction(title: group) { [weak self] _ in
                self?.field.text = group
                self?.onChange?()
            }
        })
        picker.setContentHuggingPriority(.required, for: .horizontal)
        picker.setContentCompressionResistancePriority(.required, for: .horizontal)
        let row = UIStackView(arrangedSubviews: [field, picker])
        row.spacing = 8

        addArrangedSubview(UILabel.formLabel("Group Name"))
        addArrangedSubview(row)
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func remember(_ group: String) {
        UserDefaults.standard.set(group, forKey: Self.lastGroupKey)
    }

    func setEnabled(_ enabled: Bool) {
        field.isEnabled = enabled
        picker.isEnabled = enabled
    }
}
