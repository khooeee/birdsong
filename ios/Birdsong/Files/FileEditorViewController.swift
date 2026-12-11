import Runestone
import UIKit

/// One file on the Mac: text in a syntax-coloured editor with Save, an image to zoom, or why it can't be shown.
final class FileEditorViewController: UIViewController {
    private enum Display {
        case loading
        case text
        case image
        case message(String, detail: String?)
    }

    private let client: BirdsongClient
    private let saveShortcut = IOSShortcut(.saveFile, title: "Save", action: #selector(saveCommand))
    private let sessionId: String
    private let path: String
    private var display = Display.loading {
        didSet {
            setNeedsUpdateContentUnavailableConfiguration()
            updateBarItems()
        }
    }
    private let textView = TextView()
    private var imageView: ZoomableImageView?
    /// The file's mtime when read or last saved; the Mac refuses a save if it changed since.
    private var baseMtimeMs: Double?
    private var savedText = ""
    private var hasChanges = false {
        didSet { if hasChanges != oldValue { updateBarItems() } }
    }
    private var saving = false {
        didSet { updateBarItems() }
    }
    private var loadTask: Task<Void, Never>?
    private lazy var saveButton = UIBarButtonItem(title: "Save", primaryAction: UIAction { [weak self] _ in self?.save() })
    /// Prettify and Stringify, for a JSON file.
    private lazy var formatButton: UIBarButtonItem = {
        let prettify = UIAction(title: "Prettify") { [weak self] _ in self?.formatJSON(pretty: true) }
        let stringify = UIAction(title: "Stringify") { [weak self] _ in self?.formatJSON(pretty: false) }
        let button = UIBarButtonItem(image: UIImage(systemName: "curlybraces"), menu: UIMenu(children: [prettify, stringify]))
        button.accessibilityLabel = "Format JSON"
        return button
    }()
    /// Stands in for the back button while there are unsaved changes, so leaving asks first.
    private lazy var backButton = UIBarButtonItem(
        image: UIImage(systemName: "chevron.backward"),
        primaryAction: UIAction { [weak self] _ in self?.confirmLeave() }
    )

    private var fileName: String { (path as NSString).lastPathComponent }
    private var isJSON: Bool { (path as NSString).pathExtension.lowercased() == "json" }

    init(client: BirdsongClient, sessionId: String, path: String) {
        self.client = client
        self.sessionId = sessionId
        self.path = path
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    deinit { loadTask?.cancel() }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = fileName
        navigationItem.largeTitleDisplayMode = .never
        view.backgroundColor = UIColor(resource: .canvas)
        backButton.accessibilityLabel = "Back"
        configureTextView()
        load()
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        refreshKeybindings()
    }

    func refreshKeybindings() {
        saveShortcut.update(on: self, using: client.keybindings)
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        updateBarItems()
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        navigationController?.interactivePopGestureRecognizer?.isEnabled = true
    }

    override func updateContentUnavailableConfiguration(using state: UIContentUnavailableConfigurationState) {
        switch display {
        case .loading:
            contentUnavailableConfiguration = UIContentUnavailableConfiguration.loading()
        case .message(let text, let detail):
            var config = UIContentUnavailableConfiguration.empty()
            config.image = UIImage(systemName: "doc")
            config.text = text
            config.secondaryText = detail
            contentUnavailableConfiguration = config
        case .text, .image:
            contentUnavailableConfiguration = nil
        }
    }

    private func configureTextView() {
        textView.editorDelegate = self
        textView.backgroundColor = UIColor(resource: .canvas)
        textView.isLineWrappingEnabled = true
        textView.lineSelectionDisplayType = .line
        textView.autocorrectionType = .no
        textView.autocapitalizationType = .none
        textView.smartQuotesType = .no
        textView.smartDashesType = .no
        textView.alwaysBounceVertical = true
        textView.keyboardDismissMode = .interactive
        textView.isHidden = true
        textView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(textView)
        NSLayoutConstraint.activate([
            textView.topAnchor.constraint(equalTo: view.topAnchor),
            textView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            textView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            textView.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor),
        ])
    }

    private func load() {
        loadTask?.cancel()
        display = .loading
        loadTask = Task { [weak self] in
            guard let self else { return }
            do {
                let content = try await client.readFile(path, sessionId: sessionId)
                guard !Task.isCancelled else { return }
                show(content)
            } catch {
                guard !Task.isCancelled else { return }
                display = .message("Couldn't open this file", detail: error.localizedDescription)
            }
        }
    }

    private func show(_ content: FileContent) {
        textView.isHidden = true
        imageView?.removeFromSuperview()
        imageView = nil
        switch content {
        case .text(let text, let mtimeMs):
            baseMtimeMs = mtimeMs
            savedText = text
            textView.showLineNumbers = EditorLanguages.shared.showsLineNumbers(fileName: fileName)
            textView.setState(EditorLanguages.shared.state(text: text, fileName: fileName))
            textView.isHidden = false
            hasChanges = false
            display = .text
        case .image(let data):
            guard let image = UIImage(data: data) else {
                display = .message("Can't preview this image", detail: nil)
                return
            }
            showImage(image)
            display = .image
        case .binary(let size):
            display = .message("Binary file", detail: ByteCountFormatter.string(fromByteCount: size, countStyle: .file))
        case .tooLarge(let size):
            display = .message("Too large to open", detail: ByteCountFormatter.string(fromByteCount: size, countStyle: .file))
        case .missing:
            display = .message("This file no longer exists", detail: nil)
        }
    }

    private func showImage(_ image: UIImage) {
        let imageView = ZoomableImageView(image: image)
        imageView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(imageView)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate(imageView.edgeConstraints(to: safe))
        self.imageView = imageView
    }

    @objc private func saveCommand() {
        save()
    }

    /// `overwrite` saves over changes made on the Mac since this file was read.
    private func save(overwrite: Bool = false, thenLeave: Bool = false) {
        guard case .text = display, hasChanges, !saving else { return }
        let text = textView.text
        saving = true
        Task { [weak self] in
            guard let self else { return }
            do {
                let base = overwrite ? nil : baseMtimeMs
                let result = try await client.writeFile(path, text: text, baseMtimeMs: base, sessionId: sessionId)
                saving = false
                guard result.ok else { return showConflict(thenLeave: thenLeave) }
                baseMtimeMs = result.mtimeMs
                savedText = text
                hasChanges = textView.text != text
                if thenLeave { leave() }
            } catch {
                saving = false
                showAlert(title: "Couldn't save", message: error.localizedDescription)
            }
        }
    }

    /// Lays out the text as currently edited, as one undoable edit. Invalid JSON stays as it is.
    private func formatJSON(pretty: Bool) {
        let text = textView.text
        do {
            let formatted = try JSONFormatter.format(text, pretty: pretty)
            guard formatted != text else { return }
            let all = NSRange(location: 0, length: text.utf16.count)
            textView.replaceText(in: BatchReplaceSet(replacements: [.init(range: all, text: formatted)]))
            // The old cursor may be past the new end.
            let start = NSRange(location: 0, length: 0)
            textView.selectedRange = start
            textView.scrollRangeToVisible(start)
        } catch {
            showAlert(title: "Couldn't format \(fileName)", message: error.localizedDescription)
        }
    }

    private func showConflict(thenLeave: Bool) {
        let alert = UIAlertController(
            title: "Changed on your Mac",
            message: "\(fileName) was saved somewhere else after you opened it. Reload discards your edits.",
            preferredStyle: .alert
        )
        alert.addAction(UIAlertAction(title: "Overwrite", style: .destructive) { [weak self] _ in
            self?.save(overwrite: true, thenLeave: thenLeave)
        })
        alert.addAction(UIAlertAction(title: "Reload", style: .default) { [weak self] _ in self?.load() })
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel))
        present(alert, animated: true)
    }

    private func confirmLeave() {
        let alert = UIAlertController(title: "Save changes to \(fileName)?", message: nil, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Save", style: .default) { [weak self] _ in self?.save(thenLeave: true) })
        alert.addAction(UIAlertAction(title: "Discard", style: .destructive) { [weak self] _ in self?.leave() })
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel))
        present(alert, animated: true)
    }

    private func leave() {
        hasChanges = false
        navigationController?.popViewController(animated: true)
    }

    private func updateBarItems() {
        guard isViewLoaded else { return }
        if case .text = display {
            navigationItem.rightBarButtonItems = isJSON ? [saveButton, formatButton] : [saveButton]
        } else {
            navigationItem.rightBarButtonItems = nil
        }
        saveButton.isEnabled = hasChanges && !saving
        navigationItem.hidesBackButton = hasChanges
        navigationItem.leftBarButtonItem = hasChanges ? backButton : nil
        navigationController?.interactivePopGestureRecognizer?.isEnabled = !hasChanges
    }
}

extension FileEditorViewController: @preconcurrency TextViewDelegate {
    func textViewDidChange(_ textView: TextView) {
        hasChanges = textView.text != savedText
    }
}
