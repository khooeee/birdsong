import UIKit

/// Adds and removes a session's tags, saving each change at once. Suggests the tags other sessions have.
final class SessionTagsViewController: UITableViewController {
    private enum Section: Int, CaseIterable {
        case entry, tags, suggestions
    }

    private let client: BirdsongClient
    private let sessionId: String
    private let tagsInUse: [String]
    private var tags: [String]
    private var saving = false
    private let entryCell = UITableViewCell()
    private let field = UITextField()
    private let addButton = UIButton(configuration: .plain())

    private var suggestions: [String] { tagsInUse.filter { !tags.containsTag($0) } }
    private var typed: String { (field.text ?? "").trimmingCharacters(in: .whitespacesAndNewlines) }

    init(client: BirdsongClient, session: Session, tagsInUse: [String]) {
        self.client = client
        self.tagsInUse = tagsInUse
        sessionId = session.id
        tags = session.tags ?? []
        super.init(style: .insetGrouped)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Tags"
        navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .done, primaryAction: UIAction { [weak self] _ in
            self?.finish()
        })
        tableView.keyboardDismissMode = .interactive
        tableView.register(UITableViewCell.self, forCellReuseIdentifier: "Tag")
        setUpEntry()
        updateActions()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if tags.isEmpty { field.becomeFirstResponder() }
    }

    private func setUpEntry() {
        field.placeholder = "Add a tag"
        field.accessibilityLabel = "Add a tag"
        field.returnKeyType = .done
        field.delegate = self
        field.addAction(UIAction { [weak self] _ in self?.updateActions() }, for: .editingChanged)
        addButton.configuration?.title = "Add"
        addButton.addAction(UIAction { [weak self] _ in self?.addTyped() }, for: .primaryActionTriggered)
        addButton.setContentHuggingPriority(.required, for: .horizontal)
        addButton.setContentCompressionResistancePriority(.required, for: .horizontal)

        let entry = UIStackView(arrangedSubviews: [field, addButton])
        entry.spacing = 8
        entry.translatesAutoresizingMaskIntoConstraints = false
        entryCell.selectionStyle = .none
        entryCell.contentView.addSubview(entry)
        NSLayoutConstraint.activate(entry.edgeConstraints(to: entryCell.contentView.layoutMarginsGuide))
    }

    override func numberOfSections(in tableView: UITableView) -> Int { Section.allCases.count }

    override func tableView(_ tableView: UITableView, numberOfRowsInSection section: Int) -> Int {
        switch Section(rawValue: section)! {
        case .entry: 1
        case .tags: tags.count
        case .suggestions: suggestions.count
        }
    }

    override func tableView(_ tableView: UITableView, titleForHeaderInSection section: Int) -> String? {
        section == Section.suggestions.rawValue && !suggestions.isEmpty ? "Tags in use" : nil
    }

    override func tableView(_ tableView: UITableView, cellForRowAt indexPath: IndexPath) -> UITableViewCell {
        let section = Section(rawValue: indexPath.section)!
        guard section != .entry else { return entryCell }
        let tag = section == .tags ? tags[indexPath.row] : suggestions[indexPath.row]
        let cell = tableView.dequeueReusableCell(withIdentifier: "Tag", for: indexPath)
        var content = cell.defaultContentConfiguration()
        content.text = tag
        content.image = section == .suggestions ? UIImage(systemName: "plus") : nil
        cell.contentConfiguration = content
        cell.selectionStyle = section == .suggestions ? .default : .none
        cell.accessibilityTraits = section == .suggestions ? .button : []
        cell.accessoryView = section == .tags ? removeButton(tag) : nil
        return cell
    }

    private func removeButton(_ tag: String) -> UIButton {
        var config = UIButton.Configuration.plain()
        config.image = UIImage(systemName: "xmark")
        let button = UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in
            guard let self else { return }
            save(tags.filter { $0 != tag })
        })
        button.accessibilityLabel = "Remove \(tag)"
        button.sizeToFit()
        return button
    }

    override func tableView(_ tableView: UITableView, didSelectRowAt indexPath: IndexPath) {
        tableView.deselectRow(at: indexPath, animated: true)
        guard indexPath.section == Section.suggestions.rawValue else { return }
        save(tags + [suggestions[indexPath.row]])
    }

    private func addTyped(then finish: @escaping () -> Void = {}) {
        guard !typed.isEmpty else { return }
        save(tags + [typed]) { [weak self] in
            self?.field.text = nil
            finish()
        }
    }

    /// Done keeps a tag that was typed but not added.
    private func finish() {
        if typed.isEmpty {
            dismiss(animated: true)
        } else {
            addTyped { [weak self] in self?.dismiss(animated: true) }
        }
    }

    private func save(_ next: [String], then saved: @escaping () -> Void = {}) {
        guard !saving else { return }
        saving = true
        updateActions()
        Task {
            defer {
                saving = false
                updateActions()
            }
            do {
                tags = try await client.setTags(next, sessionId: sessionId)
                tableView.reloadSections([Section.tags.rawValue, Section.suggestions.rawValue], with: .automatic)
                saved()
            } catch {
                showAlert(title: "Couldn't save tags", message: error.localizedDescription)
            }
        }
    }

    private func updateActions() {
        addButton.isEnabled = !saving && !typed.isEmpty
        navigationItem.rightBarButtonItem?.isEnabled = !saving
    }
}

extension SessionTagsViewController: UITextFieldDelegate {
    /// Adds the typed tag and keeps the keyboard up. An empty field closes the sheet.
    func textFieldShouldReturn(_ textField: UITextField) -> Bool {
        if typed.isEmpty { dismiss(animated: true) } else { addTyped() }
        return false
    }
}
