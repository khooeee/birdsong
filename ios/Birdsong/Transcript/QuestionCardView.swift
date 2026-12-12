import UIKit

/// The question a session waits on, one field per step: options to tap, an Other box when the agent takes the
/// user's own words, or a typed answer. Tapping an option of a lone pick-one question answers it.
final class QuestionCardView: UIView, UITextFieldDelegate {
    /// A failed answer; the buttons turn back on.
    var onError: ((any Error) -> Void)?
    var question: AgentQuestion? {
        didSet {
            guard question != oldValue else { return }
            isHidden = question == nil
            if question?.requestId != oldValue?.requestId {
                step = 0
                draft = QuestionDraft()
                busy = false
            }
            showStep()
        }
    }

    private var client: BirdsongClient?
    private var sessionId = ""
    private var step = 0
    private var draft = QuestionDraft()
    private var busy = false
    private let headerLabel = UILabel()
    private let scrollView = UIScrollView()
    private let contextLabel = UILabel()
    private let promptLabel = UILabel()
    private let optionsStack = UIStackView()
    private let textField = UITextField()
    private let skipButton = UIButton(configuration: .gray())
    private let backButton = UIButton(configuration: .gray())
    private let nextButton = UIButton(configuration: .accentFilled())
    private let actions = UIStackView()

    private var fields: [AgentQuestion.Field] { question?.fields ?? [] }
    private var field: AgentQuestion.Field? { fields.indices.contains(step) ? fields[step] : nil }
    private var isLone: Bool { fields.count == 1 }
    private var isLast: Bool { step == fields.count - 1 }
    /// The text field's form key: the Other box of a choice, or the field's own typed answer.
    private var textKey: String? {
        guard let field else { return nil }
        return QuestionDraft.options(for: field) == nil ? field.key : field.otherKey
    }

    override init(frame: CGRect) {
        super.init(frame: frame)
        isHidden = true
        backgroundColor = UIColor(resource: .accentSoft)
        layer.cornerRadius = 12
        for label in [headerLabel, contextLabel, promptLabel] {
            label.adjustsFontForContentSizeCategory = true
            label.numberOfLines = 0
        }
        headerLabel.font = .preferredFont(forTextStyle: .footnote)
        headerLabel.textColor = .secondaryLabel
        contextLabel.font = .preferredFont(forTextStyle: .subheadline)
        contextLabel.textColor = .secondaryLabel
        promptLabel.font = .preferredFont(forTextStyle: .headline)
        optionsStack.axis = .vertical
        optionsStack.spacing = 6
        textField.borderStyle = .roundedRect
        textField.delegate = self
        textField.returnKeyType = .next
        textField.addAction(UIAction { [weak self] _ in self?.typed() }, for: .editingChanged)
        skipButton.configuration?.title = "Skip"
        skipButton.addAction(UIAction { [weak self] _ in self?.skip() }, for: .primaryActionTriggered)
        backButton.configuration?.title = "Back"
        backButton.addAction(UIAction { [weak self] _ in self?.back() }, for: .primaryActionTriggered)
        nextButton.addAction(UIAction { [weak self] _ in self?.advance() }, for: .primaryActionTriggered)
        for view in [skipButton, UIView(), backButton, nextButton] { actions.addArrangedSubview(view) }
        actions.spacing = 8
        let body = UIStackView(arrangedSubviews: [promptLabel, contextLabel, optionsStack, textField])
        body.axis = .vertical
        body.spacing = 8
        body.translatesAutoresizingMaskIntoConstraints = false
        scrollView.addSubview(body)
        scrollView.keyboardDismissMode = .interactive
        let naturalHeight = scrollView.heightAnchor.constraint(equalTo: body.heightAnchor)
        naturalHeight.priority = .defaultHigh
        NSLayoutConstraint.activate([
            body.leadingAnchor.constraint(equalTo: scrollView.contentLayoutGuide.leadingAnchor),
            body.trailingAnchor.constraint(equalTo: scrollView.contentLayoutGuide.trailingAnchor),
            body.topAnchor.constraint(equalTo: scrollView.contentLayoutGuide.topAnchor),
            body.bottomAnchor.constraint(equalTo: scrollView.contentLayoutGuide.bottomAnchor),
            body.widthAnchor.constraint(equalTo: scrollView.frameLayoutGuide.widthAnchor),
            scrollView.heightAnchor.constraint(lessThanOrEqualToConstant: 220),
            naturalHeight,
        ])
        let stack = UIStackView(arrangedSubviews: [headerLabel, scrollView, actions])
        stack.axis = .vertical
        stack.spacing = 8
        stack.translatesAutoresizingMaskIntoConstraints = false
        addSubview(stack)
        NSLayoutConstraint.activate(stack.edgeConstraints(to: self, inset: 12))
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    /// Answers go to this session on the Mac.
    func connect(client: BirdsongClient, sessionId: String) {
        self.client = client
        self.sessionId = sessionId
    }

    func textFieldShouldReturn(_ textField: UITextField) -> Bool {
        advance()
        return false
    }

    /// Lay out the current step: its heading, its options or typed answer, and the buttons.
    private func showStep() {
        guard let question, let field else { return }
        let heading = QuestionDraft.heading(for: field, message: question.message)
        let label = question.kind == "workflowApproval" ? "Workflow approval" : "Agent question"
        headerLabel.text = ([label, heading.chip] + [isLone ? nil : "\(step + 1) of \(fields.count)"])
            .compactMap { $0 }.joined(separator: " · ")
        promptLabel.text = heading.prompt
        contextLabel.text = heading.context
        contextLabel.isHidden = heading.context == nil
        let options = QuestionDraft.options(for: field)
        textField.isHidden = textKey == nil
        textField.placeholder = options == nil ? "Answer" : "Other…"
        textField.accessibilityLabel = textField.placeholder
        textField.keyboardType = ["number", "integer"].contains(field.kind) ? .numbersAndPunctuation : .default
        textField.text = textKey.flatMap { draft.texts[$0] } ?? ""
        textField.returnKeyType = isLast ? .done : .next
        scrollView.setContentOffset(.zero, animated: false)
        showOptions()
    }

    private func showOptions() {
        optionsStack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        guard let field else { return }
        let options = QuestionDraft.options(for: field) ?? []
        optionsStack.isHidden = options.isEmpty
        for option in options { optionsStack.addArrangedSubview(button(for: option, in: field)) }
        updateButtons()
    }

    private func button(for option: AgentQuestion.Option, in field: AgentQuestion.Field) -> UIButton {
        let selected = draft.picks[field.key]?.contains(option.value) == true
        var config: UIButton.Configuration = selected ? .tinted() : .gray()
        config.title = option.label
        config.subtitle = option.description
        config.titleAlignment = .leading
        config.imagePadding = 8
        let shape = field.multiple == true ? "square" : "circle"
        config.image = UIImage(systemName: selected ? "checkmark.\(shape).fill" : shape)
        let button = UIButton(configuration: config, primaryAction: UIAction { [weak self] _ in self?.choose(option.value) })
        button.contentHorizontalAlignment = .leading
        button.isEnabled = !busy
        button.accessibilityTraits.insert(selected ? .selected : [])
        return button
    }

    private func updateButtons() {
        guard let field else { return }
        // A lone pick-one question answers on tap; everything else needs the button.
        let tapAnswers = isLone && QuestionDraft.options(for: field) != nil && field.multiple != true && field.otherKey == nil
        nextButton.isHidden = tapAnswers
        nextButton.configuration?.title = isLast ? "Submit" : "Next"
        nextButton.isEnabled = !busy && (!isLast || draft.isAnswered(fields))
        backButton.isHidden = step == 0
        backButton.isEnabled = !busy
        skipButton.isHidden = question?.kind == "workflowApproval"
        skipButton.isEnabled = !busy
        actions.isHidden = skipButton.isHidden && backButton.isHidden && nextButton.isHidden
        textField.isEnabled = !busy
    }

    private func choose(_ value: String) {
        guard let field else { return }
        var picks = draft.picks[field.key] ?? []
        if field.multiple == true {
            if let index = picks.firstIndex(of: value) { picks.remove(at: index) } else { picks.append(value) }
            draft.picks[field.key] = picks
            showOptions()
            return
        }
        draft.picks[field.key] = [value]
        if let otherKey = field.otherKey { draft.texts[otherKey] = "" }
        if isLone { submit() } else if !isLast { step += 1; showStep() } else { showStep() }
    }

    private func typed() {
        guard let field, let key = textKey else { return }
        draft.texts[key] = textField.text ?? ""
        // A single answer is either an option or the user's own words, so typing clears the pick.
        if key == field.otherKey, field.multiple != true, draft.picks[field.key] != nil {
            draft.picks[field.key] = nil
            showOptions()
        } else {
            updateButtons()
        }
    }

    private func back() {
        guard step > 0 else { return }
        step -= 1
        showStep()
    }

    private func advance() {
        guard !busy else { return }
        if isLast { submit() } else { step += 1; showStep() }
    }

    private func submit() {
        guard draft.isAnswered(fields) else { return }
        let content = draft.content(for: fields)
        send { client, requestId, sessionId in
            try await client.answerQuestion(content, requestId: requestId, sessionId: sessionId)
        }
    }

    private func skip() {
        send { client, requestId, sessionId in try await client.skipQuestion(requestId: requestId, sessionId: sessionId) }
    }

    /// An answered question leaves the session; a failed one turns the buttons back on.
    private func send(_ call: @escaping (BirdsongClient, String, String) async throws -> Void) {
        guard let question, let client, !busy else { return }
        busy = true
        textField.resignFirstResponder()
        showOptions()
        let sessionId = sessionId
        Task {
            do {
                try await call(client, question.requestId, sessionId)
            } catch {
                guard self.question?.requestId == question.requestId else { return }
                busy = false
                showOptions()
                onError?(error)
            }
        }
    }
}
