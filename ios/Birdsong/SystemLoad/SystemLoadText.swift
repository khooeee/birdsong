import UIKit

/// "CPU 45%  Mem 66%", with a number in orange when it is high and red when the Mac is about to slow down.
@MainActor
enum SystemLoadText {
    static func make(_ load: SystemLoad, style: UIFont.TextStyle) -> NSAttributedString {
        let text = NSMutableAttributedString()
        text.append(part("CPU \(load.cpu.percent)%", load.cpu.level, style))
        text.append(NSAttributedString(string: "   "))
        text.append(part("Mem \(load.memory.percent)%", load.memory.level, style))
        return text
    }

    private static func part(_ text: String, _ level: SystemLoad.Level, _ style: UIFont.TextStyle) -> NSAttributedString {
        let size = UIFont.preferredFont(forTextStyle: style).pointSize
        let color: UIColor = switch level {
        case .normal: .secondaryLabel
        case .high: .systemOrange
        case .critical: .systemRed
        }
        return NSAttributedString(string: text, attributes: [
            .font: UIFont.monospacedDigitSystemFont(ofSize: size, weight: level == .normal ? .regular : .semibold),
            .foregroundColor: color,
        ])
    }
}
