import UIKit

/// The share sheet: what's being shared, a note, and the session on the paired Mac to send it to. When the Mac can't
/// be reached it says so and offers Try Again; nothing is kept once the sheet closes.
final class ShareFormViewController: UIViewController {
    private let context: NSExtensionContext
    private let choices = ShareChoices()
    private let preview = SharePreviewView()
    private let noteField = PlaceholderTextView()
    private let errorLabel = FormErrorLabel()
    private let picker: ShareTargetPicker
    private var client: ShareClient?
    private var items = SharedItems()
    private var sender: ShareSender?
    private var isSending = false
    private lazy var sendButton = UIBarButtonItem(title: "Send", primaryAction: UIAction { [weak self] _ in self?.send() })

    init(context: NSExtensionContext) {
        self.context = context
        picker = ShareTargetPicker(fields: NewSessionShareFields(agent: ShareChoices().agent ?? .claude))
        super.init(nibName: nil, bundle: nil)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        setUpFormSheet(title: "Birdsong", confirm: sendButton)
        navigationItem.leftBarButtonItem = UIBarButtonItem(systemItem: .cancel, primaryAction: UIAction { [weak self] _ in
            self?.context.cancelRequest(withError: CocoaError(.userCancelled))
        })
        // Prominent bar buttons draw white text; the deeper light-mode terracotta keeps it legible in dark too.
        sendButton.tintColor = UIColor(resource: .accent).resolvedColor(with: UITraitCollection(userInterfaceStyle: .light))
        sendButton.isEnabled = false
        guard AIConsent.granted else {
            contentUnavailableConfiguration = UIContentUnavailableConfiguration.message(
                "Review Privacy & AI first",
                detail: "Open Birdsong on this device to allow sharing, then try again.",
                systemImage: "hand.raised"
            )
            return
        }
        guard let config = PairingStore().load() else {
            contentUnavailableConfiguration = UIContentUnavailableConfiguration.message(
                "Pair Birdsong first",
                detail: "Open Birdsong on this device and pair it with your Mac, then share again.",
                systemImage: "link"
            )
            return
        }
        // Shares go to the Mac the app is on; switch Macs in the app.
        navigationItem.subtitle = config.displayName
        client = ShareClient(config: config)

        noteField.placeholder = "Add a note…"
        noteField.accessibilityLabel = "Note"
        picker.onChange = { [weak self] in self?.updateSendButton() }
        picker.onRetry = { [weak self] in self?.loadTargets() }
        let stack = UIStackView(arrangedSubviews: [preview, noteField, errorLabel, UILabel.formLabel("Send to"), picker])
        stack.axis = .vertical
        stack.spacing = 12
        embedFormStack(stack)
        Task { await loadItems() }
        loadTargets()
    }

    private func loadItems() async {
        items = await SharedItems.load(from: context.inputItems.compactMap { $0 as? NSExtensionItem })
        preview.show(items)
        if let client { sender = ShareSender(client: client, items: items) }
        updateSendButton()
    }

    private func loadTargets() {
        guard let client else { return }
        picker.showLoading()
        Task {
            do {
                let list = try await client.sessions()
                picker.show(pinned: list.pinned, recent: list.unpinned, lastSessionId: choices.sessionId)
                await loadNewSessionChoices(client, sessions: list.unpinned + list.pinned)
            } catch {
                picker.showFailure(message(for: error))
            }
        }
    }

    /// The agents and folders New Session offers. Without them it keeps the last ones, so failures stay quiet.
    private func loadNewSessionChoices(_ client: ShareClient, sessions: [ShareTarget]) async {
        if choices.agent == nil, let newest = sessions.first.flatMap({ SessionAgent(rawValue: $0.agent) }) {
            picker.fields.agent = newest
        }
        async let agents = try? client.agents()
        async let folders = try? client.recentFolders()
        picker.fields.setAgents(await agents ?? [])
        var seen = Set<String>()
        let railFolders = sessions.map(\.cwd).filter { $0.hasPrefix("/") && seen.insert($0).inserted }
        picker.fields.setFolders((await folders).flatMap { $0.isEmpty ? nil : $0 } ?? railFolders, preferred: choices.folder)
    }

    private func send() {
        guard let sender, let destination = picker.destination, !isSending else { return }
        if case .newSession(_, let cwd) = destination, !cwd.hasPrefix("/") {
            errorLabel.show("Enter the full folder path on your Mac, starting with /.")
            return
        }
        view.endEditing(true)
        errorLabel.isHidden = true
        setSending(true)
        let note = noteField.text ?? ""
        Task {
            do {
                let session = try await sender.send(note: note, to: destination)
                choices.remember(destination, sentTo: session)
                finish(sentTo: session)
            } catch {
                setSending(false)
                sendButton.title = "Try Again"
                errorLabel.show(message(for: error))
            }
        }
    }

    /// Shows Sent for a moment, then hands you back to the app you shared from.
    private func finish(sentTo session: ShareTarget) {
        navigationItem.title = "Sent"
        navigationItem.subtitle = session.title
        Task {
            try? await Task.sleep(for: .milliseconds(700))
            context.completeRequest(returningItems: nil)
        }
    }

    private func setSending(_ sending: Bool) {
        isSending = sending
        setFormSubmitting(sending, confirmTitle: sending ? "Sending…" : nil)
        noteField.isEditable = !sending
        picker.setEnabled(!sending)
        updateSendButton()
    }

    private func updateSendButton() {
        sendButton.isEnabled = !isSending && sender != nil && !items.isEmpty && picker.destination != nil
    }

    /// The Mac's own message when it answered; otherwise what to check.
    private func message(for error: Error) -> String {
        guard error is URLError, let client else { return error.localizedDescription }
        return "Can't reach your Mac. \(client.config.reachHint)"
    }
}
