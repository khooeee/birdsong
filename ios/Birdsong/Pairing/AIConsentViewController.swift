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

        let heading = UILabel()
        heading.font = .preferredFont(forTextStyle: .title2)
        heading.adjustsFontForContentSizeCategory = true
        heading.numberOfLines = 0
        heading.text = "How Birdsong shares your data"
        stack.addArrangedSubview(heading)

        func section(_ lead: String, _ text: String, style: UIFont.TextStyle = .body) {
            func update(_ label: UILabel) {
                let font = UIFont.preferredFont(forTextStyle: style, compatibleWith: label.traitCollection)
                let content = NSMutableAttributedString(string: lead, attributes: [
                    .font: UIFont.boldSystemFont(ofSize: font.pointSize)
                ])
                content.append(NSAttributedString(string: " " + text, attributes: [.font: font]))
                label.attributedText = content
            }

            let label = UILabel()
            label.numberOfLines = 0
            stack.addArrangedSubview(label)
            update(label)
            label.registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) { (label: UILabel, _) in
                update(label)
            }
        }

        section("Your paired Mac", """
        receives drafts as you type. Agents can run commands and change files on your Mac.
        """)
        section("AI providers", """
        such as OpenAI or Anthropic may receive your prompts, images, shared items, chat history and files \
        from your Mac when you send a message.
        """)
        section("When you use voice,", """
        your Mac sends microphone audio to Inworld for transcription and reply text for speech. \
        The agent receives your transcribed prompts. Voice can stay on while your screen is locked.
        """)
        section("Before you pair,", """
        check which providers and tools the Mac uses. Their own data policies apply. Only share \
        information you have permission to send.
        """)
        let policy = UIButton(configuration: .plain(), primaryAction: UIAction(title: "Privacy Policy") { _ in
            UIApplication.shared.open(URL(string: "https://github.com/khooeee/birdsong/blob/main/docs/ios-privacy.md")!)
        })
        stack.addArrangedSubview(policy)

        if onWithdraw != nil {
            section("Withdrawing permission", """
            pauses sharing and keeps your saved Macs and drafts. Work already sent can continue on the Mac.
            """)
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
            section("The demo", "uses sample sessions on this device. No sharing, Mac or account required.", style: .footnote)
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
