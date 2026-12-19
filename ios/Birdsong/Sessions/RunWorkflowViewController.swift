import UIKit

/// Run Workflow…: picks a saved workflow and its optional input, then runs it in an open session.
final class RunWorkflowViewController: UIViewController {
    private let client: BirdsongClient
    private let session: Session
    private let workflowButton = UIButton.formMenu(label: "Workflow")
    private let inputField = PlaceholderTextView()
    private let errorLabel = FormErrorLabel()
    private var selection: String?
    private var isRunning = false
    private lazy var runButton = UIBarButtonItem(
        title: "Run",
        primaryAction: UIAction { [weak self] _ in self?.run() }
    )

    init(client: BirdsongClient, session: Session) {
        self.client = client
        self.session = session
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpFormSheet(title: "Run Workflow", confirm: runButton)
        workflowButton.configuration?.titleLineBreakMode = .byTruncatingTail
        workflowButton.showSelection("Loading…")
        workflowButton.isEnabled = false
        inputField.placeholder = "Available to workflow steps as {{input}}"
        inputField.accessibilityLabel = "Workflow input"

        let stack = UIStackView(arrangedSubviews: [
            UILabel.formLabel("Workflow"), workflowButton,
            UILabel.formLabel("Input (optional)"), inputField, errorLabel,
        ])
        stack.axis = .vertical
        stack.spacing = 8
        stack.setCustomSpacing(20, after: workflowButton)
        embedFormStack(stack)
        NSLayoutConstraint.activate([
            workflowButton.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
            inputField.heightAnchor.constraint(greaterThanOrEqualToConstant: 88),
        ])
        updateRunButton()
        Task { await loadNames() }
    }

    private func loadNames() async {
        do {
            let names = try await client.workflowNames()
            guard let first = names.first else {
                workflowButton.showSelection("None saved")
                errorLabel.show("No saved workflows yet. Add one in Settings → Workflows on your Mac.")
                return
            }
            select(first, from: names)
            workflowButton.isEnabled = !isRunning
        } catch {
            workflowButton.showSelection("Unavailable")
            errorLabel.show("Couldn't load workflows. \(error.localizedDescription)")
        }
    }

    private func select(_ name: String, from names: [String]) {
        selection = name
        workflowButton.showSelection(name)
        workflowButton.menu = UIMenu(children: names.map { item in
            UIAction(title: item, state: item == name ? .on : .off) { [weak self] _ in
                self?.errorLabel.isHidden = true
                self?.select(item, from: names)
            }
        })
        updateRunButton()
    }

    private func updateRunButton() {
        runButton.isEnabled = !isRunning && selection != nil
    }

    private func run() {
        guard !isRunning, let name = selection else { return }
        setRunning(true)
        Task {
            do {
                try await client.startWorkflow(name, input: inputField.text, sessionId: session.id)
                dismiss(animated: true)
            } catch {
                setRunning(false)
                errorLabel.show(error.localizedDescription)
            }
        }
    }

    private func setRunning(_ running: Bool) {
        isRunning = running
        setFormSubmitting(running, confirmTitle: running ? "Starting…" : "Run")
        inputField.isEditable = !running
        workflowButton.isEnabled = !running && selection != nil
        updateRunButton()
    }
}
