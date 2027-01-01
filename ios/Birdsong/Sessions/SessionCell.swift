import UIKit

/// A rail row with voice, background task, activity, approval, question, unread, pending continuation, or error details.
/// It keeps its accessory views, so a live update doesn't restart the spinner or fade the dot back in.
final class SessionCell: UICollectionViewListCell {
    private var badges: [SessionRow.Badge]?
    private lazy var dot = UnreadDotView()
    private lazy var spinner: UIActivityIndicatorView = {
        let spinner = UIActivityIndicatorView(style: .medium)
        spinner.startAnimating()
        return spinner
    }()
    private lazy var errorIcon: UIImageView = {
        let icon = UIImageView(image: UIImage(systemName: "exclamationmark.triangle.fill"))
        icon.tintColor = .systemRed
        return icon
    }()
    private lazy var approvalIcon: UIImageView = {
        let icon = UIImageView(image: UIImage(systemName: "exclamationmark.circle.fill"))
        icon.tintColor = .systemOrange
        return icon
    }()
    private lazy var questionIcon: UIImageView = {
        let icon = UIImageView(image: UIImage(systemName: "questionmark.circle.fill"))
        icon.tintColor = .systemOrange
        return icon
    }()
    private lazy var interruptedIcon: UIImageView = {
        let icon = UIImageView(image: UIImage(systemName: "stop.fill"))
        icon.tintColor = .secondaryLabel
        icon.preferredSymbolConfiguration = UIImage.SymbolConfiguration(textStyle: .caption2)
        return icon
    }()
    private lazy var voiceIcon: UIImageView = {
        let icon = UIImageView(image: UIImage(systemName: "waveform"))
        icon.tintColor = .systemIndigo
        icon.preferredSymbolConfiguration = UIImage.SymbolConfiguration(textStyle: .caption1)
        return icon
    }()
    private lazy var backgroundTaskIcon: UIImageView = {
        let icon = UIImageView(image: UIImage(systemName: "terminal"))
        icon.tintColor = .tintColor
        icon.preferredSymbolConfiguration = UIImage.SymbolConfiguration(textStyle: .caption1)
        return icon
    }()
    override init(frame: CGRect) {
        super.init(frame: frame)
        configurationUpdateHandler = { cell, state in
            cell.backgroundConfiguration = SessionCell.background(for: state)
        }
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not supported") }

    func configure(with row: SessionRow) {
        var content = defaultContentConfiguration()
        content.text = row.title
        content.textProperties.numberOfLines = 3
        if row.home {
            content.image = UIImage(systemName: "house.fill")
            content.imageProperties.tintColor = .secondaryLabel
        }
        content.secondaryTextProperties.color = .secondaryLabel
        if let detail = row.notice ?? row.error {
            let text = NSMutableAttributedString(string: "\(row.folderAndAgent)\n")
            let color: UIColor = row.notice == nil ? .systemRed : .secondaryLabel
            text.append(NSAttributedString(string: detail, attributes: [.foregroundColor: color]))
            content.secondaryAttributedText = text
            content.secondaryTextProperties.numberOfLines = row.notice == nil ? 3 : 0
        } else {
            content.secondaryText = row.folderAndAgent
            content.secondaryTextProperties.numberOfLines = 1
        }
        contentConfiguration = content
        let status = row.badges.contains(.approval) ? "Needs approval" : row.badges.contains(.question) ? "Asks a question"
            : row.badges.contains(.interrupted) ? "Interrupted" : row.unread ? "Unread" : nil
        let backgroundTask = row.badges.contains(.backgroundTask) ? "Background task running" : nil
        let spoken = [row.voice ? "Voice on" : nil, backgroundTask, row.snoozeNotice, status].compactMap { $0 }
        accessibilityValue = spoken.isEmpty ? nil : spoken.joined(separator: ", ")
        // Replacing accessories, even with equal ones, re-lays them out with a fade.
        guard row.badges != badges else { return }
        badges = row.badges
        accessories = row.badges.map(accessory) + [.disclosureIndicator()]
    }

    private func accessory(_ badge: SessionRow.Badge) -> UICellAccessory {
        let view: UIView = switch badge {
        case .voice: voiceIcon
        case .backgroundTask: backgroundTaskIcon
        case .unread: dot
        case .spinner: spinner
        case .approval: approvalIcon
        case .question: questionIcon
        case .error: errorIcon
        case .interrupted: interruptedIcon
        }
        return .customView(configuration: .init(customView: view, placement: .trailing()))
    }

    /// Raised clay at rest; a soft accent while pressed or selected.
    private static func background(for state: UICellConfigurationState) -> UIBackgroundConfiguration {
        var background = UIBackgroundConfiguration.listCell()
        let active = state.isHighlighted || state.isSelected
        background.backgroundColor = UIColor(resource: active ? .accentSoft : .raised)
        return background
    }
}
