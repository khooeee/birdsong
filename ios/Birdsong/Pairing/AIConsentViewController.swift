import UIKit

/// The offline demo is available before allowing any connection, even when upgrading with a saved pairing.
final class AIConsentViewController: UIViewController {
    var onAllow: (() -> Void)?
    var onDemo: (() -> Void)?
    var onWithdraw: (() -> Void)?

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Privacy & AI"
        view.backgroundColor = UIColor(resource: .canvas)
        let stack = UIStackView()
        stack.axis = .vertical
        stack.spacing = 16

        func paragraph(_ text: String, style: UIFont.TextStyle = .body) {
            let label = UILabel()
            label.font = .preferredFont(forTextStyle: style)
            label.adjustsFontForContentSizeCategory = true
            label.numberOfLines = 0
            label.text = text
            stack.addArrangedSubview(label)
        }

        paragraph("How Birdsong shares your data", style: .title2)
        paragraph("""
        Drafts sync to your paired Mac as you type. When you send a message, the Mac can share prompts, images, \
        shared items, chat history and files with the agent’s AI provider, such as OpenAI or Anthropic. Agents can \
        run commands and change files on the Mac.
        """)
        paragraph("""
        If you start voice, your Mac sends microphone audio to Inworld for transcription and reply text for speech. \
        The agent receives your transcribed prompts. Voice can stay on while your screen is locked.
        """)
        paragraph("""
        Check which providers and tools the Mac uses before pairing. Their own data policies apply. Only share \
        information you have permission to send.
        """)
        let policy = UIButton(configuration: .plain(), primaryAction: UIAction(title: "Privacy Policy") { _ in
            UIApplication.shared.open(URL(string: "https://github.com/khooeee/birdsong/blob/main/docs/ios-privacy.md")!)
        })
        stack.addArrangedSubview(policy)

        if onWithdraw != nil {
            paragraph("You can pause access here. This keeps saved Macs and drafts. Work already sent can continue on the Mac.")
            let stop = UIButton(configuration: .tinted(), primaryAction: UIAction(title: "Withdraw Permission") { [weak self] _ in
                self?.setConsent(false)
            })
            stack.addArrangedSubview(stop)
        } else {
            let allow = UIButton(configuration: .accentFilled(), primaryAction: UIAction(title: "Allow Sharing & Continue") { [weak self] _ in
                self?.setConsent(true)
            })
            stack.addArrangedSubview(allow)
            stack.addArrangedSubview(Self.demoButton { [weak self] in self?.onDemo?() })
            paragraph("The demo uses sample sessions on this device. No sharing, Mac or account required.", style: .footnote)
        }
        let licenses = UIButton(configuration: .plain(), primaryAction: UIAction(title: "Open Source Licenses") { [weak self] _ in
            self?.navigationController?.pushViewController(OpenSourceViewController(), animated: true)
        })
        stack.addArrangedSubview(licenses)
        embedFormStack(stack)
    }

    static func demoButton(_ action: @escaping () -> Void) -> UIButton {
        UIButton(configuration: .tinted(), primaryAction: UIAction(title: "Try a Demo") { _ in action() })
    }

    private func setConsent(_ granted: Bool) {
        guard AIConsent.setGranted(granted) else {
            showAlert(title: "Couldn’t save your choice", message: "Unlock your device and try again.")
            return
        }
        if granted { onAllow?() } else { onWithdraw?() }
    }
}
