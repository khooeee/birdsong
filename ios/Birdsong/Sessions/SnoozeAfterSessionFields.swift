import UIKit

/// Picks the session a snooze waits for: the rail's other sessions, running ones first and marked.
final class SnoozeAfterSessionFields: UIStackView {
    private var targets: [Session] = []
    private var selection: String?
    private let menuButton = UIButton(configuration: .gray())
    private let emptyLabel = UILabel()

    /// The chosen session's id; the first target until one is picked.
    var sessionId: String? {
        targets.first { $0.id == selection }?.id ?? targets.first?.id
    }

    init(sessions: [Session], excluding sessionId: String) {
        super.init(frame: .zero)
        let others = sessions.filter { $0.id != sessionId }
        targets = others.filter(\.isBusy) + others.filter { !$0.isBusy }
        axis = .vertical
        spacing = 8
        menuButton.configuration?.image = UIImage(systemName: "chevron.down")
        menuButton.configuration?.imagePlacement = .trailing
        menuButton.configuration?.imagePadding = 8
        menuButton.contentHorizontalAlignment = .fill
        menuButton.showsMenuAsPrimaryAction = true
        menuButton.accessibilityLabel = "Session"
        emptyLabel.text = "No other sessions to wait for."
        emptyLabel.font = .preferredFont(forTextStyle: .body)
        emptyLabel.adjustsFontForContentSizeCategory = true
        emptyLabel.numberOfLines = 0
        [UILabel.formLabel("Session"), menuButton, emptyLabel].forEach(addArrangedSubview)
        update()
    }

    @available(*, unavailable)
    required init(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func setEnabled(_ enabled: Bool) {
        menuButton.isEnabled = enabled
    }

    private func update() {
        let selected = targets.first { $0.id == sessionId }
        let title = selected.map(Self.title) ?? ""
        menuButton.configuration?.title = title
        menuButton.accessibilityValue = title
        menuButton.menu = UIMenu(children: targets.map { session in
            UIAction(title: Self.title(session), state: session.id == selected?.id ? .on : .off) { [weak self] _ in
                self?.selection = session.id
                self?.update()
            }
        })
        menuButton.isHidden = targets.isEmpty
        emptyLabel.isHidden = !targets.isEmpty
    }

    private static func title(_ session: Session) -> String {
        let line = session.title.split(separator: "\n", maxSplits: 1).first.map(String.init) ?? ""
        let name = line.trimmingCharacters(in: .whitespaces).isEmpty ? "Untitled session" : line
        return session.isBusy ? "\(name) (running)" : name
    }
}
