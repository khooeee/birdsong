import UIKit

/// Growing prompt field with Attach, Send, Stop, cancellation of scheduled continuations, and the tool call waiting
/// for approval. A `!` first switches it to the shell: monospace and no autocorrect.
final class ComposerView: UIView, UITextViewDelegate {
    /// The exact composer text, including whitespace and any leading `!`.
    var onSend: ((String) -> Void)?
    var onEdit: ((String) -> Void)?
    var isSending = false {
        didSet { updateField() }
    }
    var onStop: (() -> Void)?
    var resumeNotice: String? {
        didSet { resumeNoticeView.message = resumeNotice }
    }

    /// The paperclip's choices; the paperclip hides without them.
    var attachMenu: UIMenu? {
        didSet {
            attachButton.menu = attachMenu
            attachButton.isHidden = attachMenu == nil
        }
    }

    /// While an image is on its way to the Mac, the paperclip spins and can't be pressed again.
    var isAttaching = false {
        didSet {
            attachButton.configuration?.showsActivityIndicator = isAttaching
            attachButton.isEnabled = !isAttaching
        }
    }

    /// While running, sending steers (or queues) and Stop shows.
    var isRunning = false {
        didSet {
            stopButton.isHidden = !isRunning
            updatePlaceholder()
        }
    }
    /// The running turn can take a mid-turn message. Grok Build and the other agents that cannot steer leave this false.
    var canSteer = false {
        didSet { updatePlaceholder() }
    }
    var isPlanning = false {
        didSet {
            planOutline.isHidden = !isPlanning
            updatePlaceholder()
        }
    }

    /// The prediction last offered to the field, so an untouched one is replaced and an edited one kept.
    private var suggestion: PromptSuggestion?
    private var dismissedSuggestion: String?
    private var draft = ""
    private var isShellMode = false
    private let maxTextHeight: CGFloat = 140
    private let textView = UITextView()
    private let placeholder = UILabel()
    private let resumeNoticeView = ResumeNoticeView()
    let permissionBar = PermissionBarView()
    let questionCard = QuestionCardView()
    private let stack = UIStackView()
    private let planOutline = UIView()
    private lazy var textHeight = textView.heightAnchor.constraint(equalToConstant: maxTextHeight)
    private lazy var sendButton = Self.roundButton("arrow.up", style: .accentFilled()) { [weak self] in self?.send() }
    private lazy var stopButton = Self.roundButton("stop.fill", style: Self.raisedStyle) { [weak self] in self?.onStop?() }
    private lazy var attachButton = Self.roundButton("paperclip", style: Self.raisedStyle, action: nil)

    /// Stop and the paperclip sit on the field's raised clay, not the system gray.
    private static var raisedStyle: UIButton.Configuration {
        var config = UIButton.Configuration.filled()
        config.baseBackgroundColor = UIColor(resource: .raised)
        config.baseForegroundColor = .label
        return config
    }

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = UIColor(resource: .canvas)

        textView.font = .preferredFont(forTextStyle: .body)
        textView.adjustsFontForContentSizeCategory = true
        textView.isScrollEnabled = false
        textView.backgroundColor = UIColor(resource: .raised)
        textView.layer.cornerRadius = 19
        textView.layer.cornerCurve = .continuous
        textView.layer.borderWidth = 1
        textView.textContainerInset = UIEdgeInsets(top: 9, left: 10, bottom: 9, right: 10)
        textView.delegate = self
        planOutline.translatesAutoresizingMaskIntoConstraints = false
        planOutline.isUserInteractionEnabled = false
        planOutline.isHidden = true
        planOutline.layer.cornerRadius = 24
        planOutline.layer.cornerCurve = .continuous
        planOutline.layer.borderWidth = 2
        updateBorder()
        // A layer's CGColor doesn't follow light and dark by itself.
        registerForTraitChanges([UITraitUserInterfaceStyle.self]) { (self: Self, _) in self.updateBorder() }

        placeholder.font = textView.font
        placeholder.textColor = .placeholderText
        placeholder.text = "Message"
        placeholder.translatesAutoresizingMaskIntoConstraints = false
        textView.addSubview(placeholder)

        stopButton.isHidden = true
        attachButton.isHidden = true
        attachButton.showsMenuAsPrimaryAction = true
        attachButton.accessibilityLabel = "Attach an image"
        sendButton.isEnabled = false
        resumeNoticeView.onCancel = { [weak self] in self?.onStop?() }
        let row = UIStackView(arrangedSubviews: [attachButton, textView, stopButton, sendButton])
        row.alignment = .bottom
        row.spacing = 8
        for view in [permissionBar, questionCard, resumeNoticeView, row] { stack.addArrangedSubview(view) }
        stack.axis = .vertical
        stack.spacing = 8
        stack.translatesAutoresizingMaskIntoConstraints = false
        addSubview(stack)
        addSubview(planOutline)
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: topAnchor, constant: 8),
            stack.leadingAnchor.constraint(equalTo: layoutMarginsGuide.leadingAnchor),
            stack.trailingAnchor.constraint(equalTo: layoutMarginsGuide.trailingAnchor),
            // Above the keyboard when it shows, else above the home indicator; the canvas still reaches the edge.
            stack.bottomAnchor.constraint(equalTo: keyboardLayoutGuide.topAnchor, constant: -8),
            planOutline.topAnchor.constraint(equalTo: stack.topAnchor, constant: -5),
            planOutline.leadingAnchor.constraint(equalTo: stack.leadingAnchor, constant: -5),
            planOutline.trailingAnchor.constraint(equalTo: stack.trailingAnchor, constant: 5),
            planOutline.bottomAnchor.constraint(equalTo: stack.bottomAnchor, constant: 5),
            placeholder.leadingAnchor.constraint(equalTo: textView.leadingAnchor, constant: 15),
            placeholder.topAnchor.constraint(equalTo: textView.topAnchor, constant: 9),
        ])
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// What the session shows above the prompt field: a pending quota retry, a waiting approval or question, and the
    /// prediction.
    func show(_ session: Session?) {
        resumeNotice = session?.continuationNotice
        permissionBar.request = session?.permissionRequest
        questionCard.question = session?.question
        suggest(session?.promptSuggestion)
    }

    /// A row below the prompt field, such as the model and effort pills.
    func addAccessory(_ view: UIView) {
        stack.addArrangedSubview(view)
    }

    /// Fill an empty field with the agent's new prediction, or swap out an untouched older one. While typing,
    /// the text is selected so the next keystroke replaces it.
    func suggest(_ next: PromptSuggestion?) {
        guard suggestion?.id != next?.id else { return }
        suggestion = next
        showDraft()
    }

    func setDraft(_ text: String) {
        draft = text
        showDraft()
    }

    private func showDraft() {
        let showingSuggestion = draft.isEmpty && suggestion?.id != dismissedSuggestion
        let text = showingSuggestion ? suggestion?.text ?? "" : draft
        guard textView.text != text else { return }
        textView.text = text
        updateField()
        if showingSuggestion && textView.isFirstResponder {
            textView.selectedRange = NSRange(location: 0, length: (text as NSString).length)
        }
    }

    /// Image paths on the Mac, put in at the cursor (or the end) as the desktop's paste does.
    func insertPaths(_ paths: [String]) {
        guard !paths.isEmpty else { return }
        let range = textView.isFirstResponder ? textView.selectedRange : NSRange(location: (textView.text as NSString).length, length: 0)
        let next = PromptPaths.insert(paths, into: textView.text, at: range)
        textView.text = next.text
        textView.selectedRange = NSRange(location: next.cursor, length: 0)
        textViewDidChange(textView)
    }

    func textViewDidChange(_ textView: UITextView) {
        draft = textView.text
        dismissedSuggestion = suggestion?.id
        onEdit?(draft)
        updateField()
    }

    private func updateField() {
        let command = ShellCommand.from(textView.text)
        let hasText = !textView.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        placeholder.isHidden = !textView.text.isEmpty
        sendButton.isEnabled = !isSending && (command.map { !$0.isEmpty } ?? hasText)
        if (command != nil) != isShellMode { setShellMode(command != nil) }
        let fitting = textView.sizeThatFits(CGSize(width: textView.bounds.width, height: .greatestFiniteMagnitude))
        let overflows = fitting.height > maxTextHeight
        guard overflows != textView.isScrollEnabled else { return }
        textView.isScrollEnabled = overflows
        textHeight.isActive = overflows
    }

    private func updateBorder() {
        let color = isShellMode ? UIColor.tintColor : UIColor(resource: .border)
        textView.layer.borderColor = color.resolvedColor(with: traitCollection).cgColor
        planOutline.layer.borderColor = UIColor(resource: .accent).resolvedColor(with: traitCollection).cgColor
    }

    private func setShellMode(_ on: Bool) {
        isShellMode = on
        textView.setShellTraits(on)
        sendButton.configuration?.image = UIImage(
            systemName: on ? "terminal" : "arrow.up",
            withConfiguration: UIImage.SymbolConfiguration(weight: .semibold)
        )
        sendButton.accessibilityLabel = on ? "Run command" : "Send"
        updateBorder()
    }

    private func send() {
        let text = textView.text ?? ""
        let command = ShellCommand.from(text)
        guard !isSending, !(command ?? text.trimmingCharacters(in: .whitespacesAndNewlines)).isEmpty else { return }
        dismissedSuggestion = suggestion?.id
        onSend?(text)
    }

    private func updatePlaceholder() {
        if isPlanning {
            placeholder.text = isRunning ? "Queue a follow-up…" : "Describe or revise the plan…"
        } else if isRunning {
            placeholder.text = canSteer ? "Steer…" : "Queue a follow-up…"
        } else {
            placeholder.text = "Message"
        }
    }

    private static func roundButton(
        _ symbol: String,
        style: UIButton.Configuration,
        action: (() -> Void)?
    ) -> UIButton {
        var config = style
        config.image = UIImage(systemName: symbol, withConfiguration: UIImage.SymbolConfiguration(weight: .semibold))
        config.cornerStyle = .capsule
        let button = UIButton(configuration: config, primaryAction: action.map { action in UIAction { _ in action() } })
        NSLayoutConstraint.activate([
            button.widthAnchor.constraint(equalToConstant: 38),
            button.heightAnchor.constraint(equalToConstant: 38),
        ])
        return button
    }
}
