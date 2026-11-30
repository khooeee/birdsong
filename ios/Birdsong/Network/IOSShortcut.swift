import UIKit

/// Keeps a controller's hardware command in sync with desktop keybinding settings.
@MainActor
final class IOSShortcut {
    enum Command: String {
        case saveFile, selectDiff

        var defaultChord: String {
            switch self {
            case .saveFile: "Meta+S"
            case .selectDiff: "Shift+Meta+D"
            }
        }
    }

    private let command: Command
    private let title: String
    private let action: Selector
    private var current: [String]?
    private var installed: [UIKeyCommand] = []

    init(_ command: Command, title: String, action: Selector) {
        self.command = command
        self.title = title
        self.action = action
    }

    func update(on controller: UIViewController, using bindings: [String: [String]], enabled: Bool = true) {
        // An empty list clears the command. An older desktop leaves it at the built-in shortcut.
        let chords = enabled ? bindings[command.rawValue] ?? [command.defaultChord] : []
        guard current != chords else { return }
        current = chords
        installed.forEach(controller.removeKeyCommand)
        installed = chords.compactMap { chord in
            let parts = chord.split(separator: "+")
            guard let key = parts.last, let input = Self.input(String(key)) else { return nil }
            var flags: UIKeyModifierFlags = []
            for modifier in parts.dropLast() {
                switch modifier {
                case "Control": flags.insert(.control)
                case "Alt": flags.insert(.alternate)
                case "Shift": flags.insert(.shift)
                case "Meta": flags.insert(.command)
                default: return nil
                }
            }
            return UIKeyCommand(title: title, action: action, input: input, modifierFlags: flags)
        }
        installed.forEach(controller.addKeyCommand)
    }

    private static func input(_ key: String) -> String? {
        if key.count == 1 { return key.lowercased() }
        return namedInputs[key]
    }

    private static let namedInputs = [
        "ArrowUp": UIKeyCommand.inputUpArrow, "ArrowDown": UIKeyCommand.inputDownArrow,
        "ArrowLeft": UIKeyCommand.inputLeftArrow, "ArrowRight": UIKeyCommand.inputRightArrow,
        "Home": UIKeyCommand.inputHome, "End": UIKeyCommand.inputEnd, "Escape": UIKeyCommand.inputEscape,
        "PageUp": UIKeyCommand.inputPageUp, "PageDown": UIKeyCommand.inputPageDown,
        "F1": UIKeyCommand.f1, "F2": UIKeyCommand.f2, "F3": UIKeyCommand.f3,
        "F4": UIKeyCommand.f4, "F5": UIKeyCommand.f5, "F6": UIKeyCommand.f6,
        "F7": UIKeyCommand.f7, "F8": UIKeyCommand.f8, "F9": UIKeyCommand.f9,
        "F10": UIKeyCommand.f10,
        "Tab": "\t", "Space": " ", "Backquote": "`", "Minus": "-", "Equal": "=",
        "BracketLeft": "[", "BracketRight": "]", "Backslash": "\\", "Semicolon": ";",
        "Quote": "'", "Comma": ",", "Period": ".", "Slash": "/",
    ]
}
