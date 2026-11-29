enum SessionAgent: String, CaseIterable, Sendable {
    case antigravity, claude, codex, copilot, cursor, devin, kilo, vibe, opencode, pi

    var label: String {
        switch self {
        case .antigravity: "Antigravity"
        case .claude: "Claude Code"
        case .codex: "Codex"
        case .copilot: "Copilot"
        case .cursor: "Cursor"
        case .devin: "Devin"
        case .kilo: "Kilo"
        case .vibe: "Mistral Vibe"
        case .opencode: "OpenCode"
        case .pi: "Pi"
        }
    }

    /// Agents that title a session from its first prompt; Pi only names one on `/name`, and OpenCode and Kilo never send a title.
    var generatesTitles: Bool {
        ![.kilo, .opencode, .pi].contains(self)
    }
}
