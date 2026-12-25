import UIKit

/// Scan or paste the desktop's `birdsong://` link; Connect checks it before saving.
final class PairViewController: UIViewController {
    var onDemo: (() -> Void)?
    var onWithdraw: (() -> Void)?
    var onDelete: ((ServerConfig) -> Void)?
    private lazy var demoButton = AIConsentViewController.demoButton { [weak self] in self?.onDemo?() }
    private let onPaired: (ServerConfig) -> Void
    private var savedServers: [ServerConfig]
    private let scroll = UIScrollView()
    private let stack = UIStackView()
    private let savedHeader = UILabel()
    private var savedRows: [(config: ServerConfig, row: UIStackView)] = []
    private let linkField = UITextField()
    private let nameField = UITextField()
    private let errorLabel = UILabel()
    private var connectionActions: [UIButton] = []
    /// The name last filled in from a link, so a later paste can replace it but never a name the user typed.
    private var filledName: String?
    private lazy var connectButton = UIButton(
        configuration: .accentFilled(),
        primaryAction: UIAction(title: "Connect") { [weak self] _ in self?.connect() }
    )
    private lazy var scanButton: UIButton = {
        var configuration = UIButton.Configuration.tinted()
        configuration.image = UIImage(systemName: "qrcode.viewfinder")
        configuration.imagePadding = 8
        return UIButton(
            configuration: configuration,
            primaryAction: UIAction(title: "Scan QR Code") { [weak self] _ in self?.scanQRCode() }
        )
    }()

    init(prefill: String?, savedServers: [ServerConfig], onPaired: @escaping (ServerConfig) -> Void) {
        self.onPaired = onPaired
        self.savedServers = savedServers
        super.init(nibName: nil, bundle: nil)
        linkField.text = prefill
        fillSuggestedName()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = "Pair with Desktop"
        view.backgroundColor = UIColor(resource: .canvas)

        let steps = UILabel()
        steps.numberOfLines = 0
        steps.font = .preferredFont(forTextStyle: .body)
        steps.textColor = .secondaryLabel
        steps.text = """
        1. On your desktop app, open Birdsong Settings → Mobile.
        2. To connect on the same local network, tick "Allow the mobile apps" on the local network.
        3. To connect from anywhere, tick "Allow the mobile apps" over Tailscale, and run the tailscale server \
        command it shows.
        4. Under the one you ticked, click "Show QR Code" and scan it with the button below, or click Copy next to the \
        pairing link and paste it here.
        """

        linkField.placeholder = "birdsong://…"
        linkField.borderStyle = .roundedRect
        linkField.backgroundColor = UIColor(resource: .raised)
        linkField.font = .monospacedSystemFont(ofSize: 15, weight: .regular)
        linkField.autocapitalizationType = .none
        linkField.autocorrectionType = .no
        linkField.keyboardType = .URL
        linkField.clearButtonMode = .whileEditing
        linkField.returnKeyType = .go
        linkField.addAction(UIAction { [weak self] _ in self?.connect() }, for: .editingDidEndOnExit)
        linkField.addAction(UIAction { [weak self] _ in self?.fillSuggestedName() }, for: .editingChanged)

        nameField.placeholder = "Server name (required)"
        nameField.borderStyle = .roundedRect
        nameField.backgroundColor = UIColor(resource: .raised)
        nameField.autocorrectionType = .no
        nameField.clearButtonMode = .whileEditing
        nameField.returnKeyType = .next
        nameField.addAction(UIAction { [weak self] _ in self?.linkField.becomeFirstResponder() }, for: .editingDidEndOnExit)

        errorLabel.numberOfLines = 0
        errorLabel.font = .preferredFont(forTextStyle: .footnote)
        errorLabel.textColor = .systemRed

        stack.addArrangedSubview(steps)
        stack.axis = .vertical
        stack.spacing = 16
        stack.translatesAutoresizingMaskIntoConstraints = false
        if !savedServers.isEmpty {
            savedHeader.text = "Saved connections"
            savedHeader.font = .preferredFont(forTextStyle: .headline)
            stack.addArrangedSubview(savedHeader)
            for config in savedServers {
                let row = UIStackView()
                row.axis = .horizontal
                row.spacing = 8
                row.alignment = .center
                row.distribution = .fill
                let button = UIButton(
                    configuration: .tinted(),
                    primaryAction: UIAction(title: "Switch to \(config.displayName)") { [weak self] _ in
                        self?.connect(config)
                    }
                )
                button.contentHorizontalAlignment = .leading
                button.setContentHuggingPriority(UILayoutPriority(rawValue: 1), for: .horizontal)
                button.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
                row.addArrangedSubview(button)
                var deleteConfig = UIButton.Configuration.plain()
                deleteConfig.image = UIImage(systemName: "trash")
                deleteConfig.baseForegroundColor = .systemRed
                let delete = UIButton(
                    configuration: deleteConfig,
                    primaryAction: UIAction { [weak self] _ in self?.delete(config, row: row) }
                )
                delete.accessibilityLabel = "Delete \(config.displayName)"
                delete.setContentHuggingPriority(.required, for: .horizontal)
                delete.setContentCompressionResistancePriority(.required, for: .horizontal)
                delete.widthAnchor.constraint(equalToConstant: 44).isActive = true
                row.addArrangedSubview(delete)
                connectionActions.append(button)
                connectionActions.append(delete)
                savedRows.append((config, row))
                stack.addArrangedSubview(row)
            }
        }
        connectionActions.append(scanButton)
        stack.addArrangedSubview(scanButton)
        stack.addArrangedSubview(nameField)
        stack.addArrangedSubview(linkField)
        stack.addArrangedSubview(connectButton)
        stack.addArrangedSubview(errorLabel)
        if onDemo != nil { stack.addArrangedSubview(demoButton) }
        let privacy = UIButton(configuration: .plain(), primaryAction: UIAction(title: "Privacy & AI") { [weak self] _ in
            guard let self else { return }
            let notice = AIConsentViewController()
            notice.onWithdraw = onWithdraw
            navigationController?.pushViewController(notice, animated: true)
        })
        connectionActions.append(privacy)
        stack.addArrangedSubview(privacy)

        scroll.keyboardDismissMode = .interactive
        scroll.translatesAutoresizingMaskIntoConstraints = false
        scroll.addSubview(stack)
        view.addSubview(scroll)
        NSLayoutConstraint.activate([
            scroll.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            scroll.leadingAnchor.constraint(equalTo: view.readableContentGuide.leadingAnchor),
            scroll.trailingAnchor.constraint(equalTo: view.readableContentGuide.trailingAnchor),
            scroll.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor),
            stack.topAnchor.constraint(equalTo: scroll.contentLayoutGuide.topAnchor, constant: 24),
            stack.leadingAnchor.constraint(equalTo: scroll.contentLayoutGuide.leadingAnchor),
            stack.trailingAnchor.constraint(equalTo: scroll.contentLayoutGuide.trailingAnchor),
            stack.bottomAnchor.constraint(equalTo: scroll.contentLayoutGuide.bottomAnchor, constant: -24),
            stack.widthAnchor.constraint(equalTo: scroll.frameLayoutGuide.widthAnchor),
        ])
        NotificationCenter.default.addObserver(
            self, selector: #selector(revealFocusedField), name: UIResponder.keyboardDidShowNotification, object: nil
        )
    }

    /// Scrolls the field being typed in above the keyboard, with everything down to Connect when it fits.
    @objc private func revealFocusedField() {
        guard let field = [nameField, linkField].first(where: \.isFirstResponder) else { return }
        view.layoutIfNeeded()
        let form = field.frame.union(connectButton.frame).insetBy(dx: 0, dy: -stack.spacing)
        let target = form.height <= scroll.bounds.height ? form : field.frame
        scroll.scrollRectToVisible(stack.convert(target, to: scroll), animated: true)
    }

    /// Names a pasted or scanned link's server: its saved name, else the one the desktop suggests.
    private func fillSuggestedName() {
        let current = nameField.text ?? ""
        guard current.isEmpty || current == filledName,
              let link = linkField.text, let config = ServerConfig(link: link),
              let name = savedServers.first(where: { $0.baseURL == config.baseURL })?.name
                ?? ServerConfig.suggestedName(inLink: link)
        else { return }
        nameField.text = name
        filledName = name
    }

    private func delete(_ config: ServerConfig, row: UIStackView) {
        onDelete?(config)
        savedServers.removeAll { $0.baseURL == config.baseURL }
        savedRows.removeAll { $0.row === row }
        stack.removeArrangedSubview(row)
        row.removeFromSuperview()
        if savedServers.isEmpty {
            stack.removeArrangedSubview(savedHeader)
            savedHeader.removeFromSuperview()
        }
    }

    /// Fills the form from the desktop's QR code, like opening its link from the Camera; the user still taps Connect.
    private func scanQRCode() {
        errorLabel.text = nil
        view.endEditing(true)
        scanButton.isEnabled = false
        Task {
            defer { scanButton.isEnabled = true }
            if let reason = await PairingScannerViewController.unavailableReason() {
                errorLabel.text = reason
                return
            }
            guard viewIfLoaded?.window != nil, presentedViewController == nil else { return }
            let scanner = PairingScannerViewController { [weak self] link in
                self?.linkField.text = link
                self?.fillSuggestedName()
            }
            present(UINavigationController(rootViewController: scanner), animated: true)
        }
    }

    private func connect() {
        // Errors show below Connect, where the keyboard would cover them.
        view.endEditing(true)
        guard let name = nameField.text?.trimmingCharacters(in: .whitespacesAndNewlines), !name.isEmpty else {
            errorLabel.text = "Enter a server name."
            return
        }
        guard let config = ServerConfig(link: linkField.text ?? "", name: nameField.text) else {
            errorLabel.text = "That isn't a Birdsong link. Copy it from Birdsong's Settings → Mobile."
            return
        }
        connect(config)
    }

    private func connect(_ config: ServerConfig) {
        view.endEditing(true)
        errorLabel.text = nil
        setBusy(true)
        Task {
            defer { setBusy(false) }
            do {
                try await BirdsongClient(config: config).checkConnection()
                guard viewIfLoaded?.window != nil, AIConsent.granted else { return }
                onPaired(config)
            } catch {
                // An answer means the Mac was reached, so there is nothing to check.
                let hint = error is ServerError || error is WrongMacError ? "" : "\n\(config.reachHint) Then try again."
                errorLabel.text = "Couldn't reach Birdsong: \(error.localizedDescription)\(hint)"
            }
        }
    }

    private func setBusy(_ busy: Bool) {
        connectButton.configuration?.showsActivityIndicator = busy
        connectButton.isEnabled = !busy
        demoButton.isEnabled = !busy
        linkField.isEnabled = !busy
        nameField.isEnabled = !busy
        connectionActions.forEach { $0.isEnabled = !busy }
    }
}
