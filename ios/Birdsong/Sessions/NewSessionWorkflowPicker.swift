import UIKit

/// Shows saved names when the paired Mac has workflows.
final class NewSessionWorkflowPicker: UIStackView {
    private let button = UIButton.formMenu(label: "Workflow")
    private let errorLabel = FormErrorLabel()
    private(set) var selection: String?
    var onChange: (() -> Void)?

    init() {
        super.init(frame: .zero)
        axis = .vertical
        spacing = 8
        isHidden = true
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func load(from client: BirdsongClient) async {
        do {
            let names = try await client.workflowNames()
            guard !names.isEmpty else { return }
            button.configuration?.titleLineBreakMode = .byTruncatingTail
            button.heightAnchor.constraint(greaterThanOrEqualToConstant: 44).isActive = true
            addArrangedSubview(UILabel.formLabel("Workflow"))
            addArrangedSubview(button)
            addArrangedSubview(errorLabel)
            updateMenu(names)
        } catch let error as ServerError where error.status == 404 {
            return
        } catch {
            addArrangedSubview(errorLabel)
            errorLabel.show("Couldn't load workflows. \(error.localizedDescription)")
        }
        isHidden = false
    }

    func showMcpRequirement(_ required: Bool) {
        guard button.menu != nil, errorLabel.isHidden == required else { return }
        if required {
            errorLabel.show("Turn on the birdsong MCP server to run a workflow.")
        } else {
            errorLabel.isHidden = true
        }
    }

    private func updateMenu(_ names: [String]) {
        button.showSelection(selection ?? "None")
        let choices: [String?] = [nil] + names
        button.menu = UIMenu(children: choices.map { name in
            UIAction(title: name ?? "None", state: selection == name ? .on : .off) { [weak self] _ in
                self?.selection = name
                self?.updateMenu(names)
                self?.onChange?()
            }
        })
    }
}
