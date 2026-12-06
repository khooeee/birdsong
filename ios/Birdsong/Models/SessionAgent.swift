enum SessionAgent: String, CaseIterable, Sendable {
    case antigravity, claude, codex, copilot, cursor, devin, kilo, vibe, muse, opencode, pi

    var label: String {
        switch self {
        case .antigravity: "Antigravity"
        case .claude: "Claude Code"
        case .codex: "Codex"
        case .copilot: "Copilot"
        case .cursor: "Grok Build"
        case .devin: "Devin"
        case .kilo: "Kilo"
        case .vibe: "Mistral Vibe"
        case .muse: "Muse Code"
        case .opencode: "OpenCode"
        case .pi: "Pi"
        }
    }

    /// Agents that title a session from its first prompt; Pi only names one on `/name`, OpenCode and Kilo never send a title, and Muse sends a random name.
    var generatesTitles: Bool {
        ![.kilo, .muse, .opencode, .pi].contains(self)
    }
}
