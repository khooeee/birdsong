import UIKit

/// A unified, read-only patch fetched when a file is opened.
final class DiffPatchViewController: UIViewController {
    private let client: BirdsongClient
    private let sessionId: String
    private let root: String
    private let file: GitDiffFile
    private let scope: GitDiffScope
    private let textView = UITextView(usingTextLayoutManager: true)
    private var patch: GitFilePatch?
    private var fullContext = false
    private var failure: String?
    private var loadTask: Task<Void, Never>?

    init(client: BirdsongClient, sessionId: String, root: String, file: GitDiffFile, scope: GitDiffScope) {
        self.client = client
        self.sessionId = sessionId
        self.root = root
        self.file = file
        self.scope = scope
        super.init(nibName: nil, bundle: nil)
        title = (file.path as NSString).lastPathComponent
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    deinit { loadTask?.cancel() }

    override func viewDidLoad() {
        super.viewDidLoad()
        navigationItem.largeTitleDisplayMode = .never
        navigationItem.subtitle = file.displayPath
        view.backgroundColor = UIColor(resource: .canvas)
        textView.frame = view.bounds
        textView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        textView.backgroundColor = .clear
        textView.isEditable = false
        textView.alwaysBounceVertical = true
        textView.textContainerInset = UIEdgeInsets(top: 12, left: 12, bottom: 12, right: 12)
        textView.textContainer.lineBreakMode = .byCharWrapping
        view.addSubview(textView)
        load()
    }

    override func updateContentUnavailableConfiguration(using state: UIContentUnavailableConfigurationState) {
        if let failure {
            var configuration = UIContentUnavailableConfiguration.empty()
            configuration.text = "Couldn't load this diff"
            configuration.secondaryText = failure
            configuration.button = .bordered()
            configuration.button.title = "Retry"
            configuration.buttonProperties.primaryAction = UIAction { [weak self] _ in self?.load() }
            contentUnavailableConfiguration = configuration
        } else {
            contentUnavailableConfiguration = patch == nil ? UIContentUnavailableConfiguration.loading() : nil
        }
    }

    private func load() {
        loadTask?.cancel()
        patch = nil
        failure = nil
        textView.attributedText = nil
        setNeedsUpdateContentUnavailableConfiguration()
        updateMenu()
        loadTask = Task { [weak self, client, sessionId, root, file, scope, fullContext] in
            do {
                let patch = try await client.gitPatch(
                    sessionId: sessionId, root: root, file: file, scope: scope, fullContext: fullContext
                )
                guard !Task.isCancelled else { return }
                self?.show(patch)
            } catch {
                guard !Task.isCancelled else { return }
                self?.failure = error.localizedDescription
                self?.setNeedsUpdateContentUnavailableConfiguration()
            }
        }
    }

    private func updateMenu() {
        guard fullContext || patch?.hunks.isEmpty == false else {
            navigationItem.rightBarButtonItem = nil
            return
        }
        let context = UIAction(title: fullContext ? "Show Changed Lines" : "Show Full Context") { [weak self] _ in
            self?.fullContext.toggle()
            self?.load()
        }
        let button = UIBarButtonItem(image: UIImage(systemName: "ellipsis.circle"), menu: UIMenu(children: [context]))
        button.accessibilityLabel = "Diff options"
        navigationItem.rightBarButtonItem = button
    }

    private func show(_ patch: GitFilePatch) {
        self.patch = patch
        let output = NSMutableAttributedString()
        let font = UIFontMetrics(forTextStyle: .footnote).scaledFont(for: .monospacedSystemFont(ofSize: 13, weight: .regular))
        let digits = patch.hunks.lazy.flatMap(\.lines).reduce(1) { width, line in
            max(width, String(max(line.oldLine ?? 0, line.newLine ?? 0)).count)
        }
        func append(_ text: String, color: UIColor = .label, background: UIColor = .clear) {
            output.append(NSAttributedString(string: text + "\n", attributes: [
                .font: font, .foregroundColor: color, .backgroundColor: background,
            ]))
        }
        func number(_ value: Int?) -> String {
            let text = value.map(String.init) ?? ""
            return String(repeating: " ", count: digits - text.count) + text
        }

        if let note = patch.note { append(note, color: .secondaryLabel) }
        for hunk in patch.hunks {
            append(hunk.heading, color: .secondaryLabel, background: .tertiarySystemFill)
            for line in hunk.lines {
                let prefix = "\(number(line.oldLine)) \(number(line.newLine)) "
                switch line.kind {
                case .added: append(prefix + "+ " + line.text, background: UIColor.systemGreen.withAlphaComponent(0.16))
                case .removed: append(prefix + "− " + line.text, background: UIColor.systemRed.withAlphaComponent(0.16))
                case .context: append(prefix + "  " + line.text)
                case .note: append(line.text, color: .secondaryLabel)
                }
            }
        }
        textView.attributedText = output
        textView.setContentOffset(CGPoint(x: 0, y: -textView.adjustedContentInset.top), animated: false)
        updateMenu()
        setNeedsUpdateContentUnavailableConfiguration()
    }
}
