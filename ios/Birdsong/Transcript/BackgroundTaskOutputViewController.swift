import UIKit

/// What a background task prints, read again every two seconds while it runs and this screen shows.
final class BackgroundTaskOutputViewController: UIViewController {
    private let client: BirdsongClient
    private let sessionId: String
    // The older text layout knows the full height, which following the end needs.
    private let textView = UITextView(usingTextLayoutManager: false)
    private var output: String?
    private var failure: String?
    private var readTask: Task<Void, Never>?
    var task: BackgroundTask {
        didSet {
            showStatus()
            // One more read for its last lines.
            if task.isRunning != oldValue.isRunning, readTask != nil { startReading() }
        }
    }

    init(client: BirdsongClient, sessionId: String, task: BackgroundTask) {
        self.client = client
        self.sessionId = sessionId
        self.task = task
        super.init(nibName: nil, bundle: nil)
        title = task.displayName
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        navigationItem.largeTitleDisplayMode = .never
        navigationItem.rightBarButtonItem = dismissButton(.done)
        view.backgroundColor = UIColor(resource: .canvas)
        textView.frame = view.bounds
        textView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        textView.backgroundColor = .clear
        textView.isEditable = false
        textView.alwaysBounceVertical = true
        textView.font = UIFontMetrics(forTextStyle: .footnote).scaledFont(for: .monospacedSystemFont(ofSize: 13, weight: .regular))
        textView.adjustsFontForContentSizeCategory = true
        textView.textContainerInset = UIEdgeInsets(top: 12, left: 12, bottom: 12, right: 12)
        view.addSubview(textView)
        showStatus()
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        startReading()
    }

    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        readTask?.cancel()
        readTask = nil
    }

    override func updateContentUnavailableConfiguration(using state: UIContentUnavailableConfigurationState) {
        if let failure, output == nil {
            contentUnavailableConfiguration = UIContentUnavailableConfiguration.message(
                "Couldn't load the output", detail: failure, retry: UIAction { [weak self] _ in self?.startReading() }
            )
        } else if output?.isEmpty == true {
            var empty = UIContentUnavailableConfiguration.empty()
            empty.text = "No output yet"
            contentUnavailableConfiguration = empty
        } else {
            contentUnavailableConfiguration = output == nil ? UIContentUnavailableConfiguration.loading() : nil
        }
    }

    private func startReading() {
        readTask?.cancel()
        readTask = Task { [weak self, client, sessionId, id = task.id] in
            while !Task.isCancelled {
                do {
                    let text = try await client.backgroundTaskOutput(id, sessionId: sessionId)
                    guard !Task.isCancelled else { return }
                    self?.show(text)
                } catch {
                    guard !Task.isCancelled else { return }
                    self?.failure = error.localizedDescription
                    self?.setNeedsUpdateContentUnavailableConfiguration()
                }
                guard self?.task.isRunning == true else { return }
                do { try await Task.sleep(for: .seconds(2)) } catch { return }
            }
        }
    }

    /// Keeps the end in view unless you scrolled up, and leaves text you're selecting alone.
    private func show(_ text: String) {
        failure = nil
        defer { setNeedsUpdateContentUnavailableConfiguration() }
        guard output != text, textView.selectedRange.length == 0 else { return }
        let first = output == nil
        output = text
        let end = textView.contentSize.height + textView.adjustedContentInset.bottom - textView.bounds.height
        let atEnd = first || textView.contentOffset.y >= end - 24
        textView.text = text
        guard atEnd else { return }
        textView.layoutIfNeeded()
        textView.scrollRangeToVisible(NSRange(location: (text as NSString).length, length: 0))
    }

    private func showStatus() {
        navigationItem.subtitle = task.state == .running ? "Running" : task.status
    }
}
