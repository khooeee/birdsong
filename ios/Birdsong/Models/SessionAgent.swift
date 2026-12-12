enum SessionAgent: String, CaseIterable, Sendable {
    case antigravity, claude, codex, copilot, devin, grok, kilo, vibe, muse, opencode, pi

    var label: String {
        switch self {
        case .antigravity: "Antigravity"
        case .claude: "Claude Code"
        case .codex: "Codex"
        case .copilot: "Copilot"
        case .devin: "Devin"
        case .grok: "Grok Build"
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

    /// `agents` in the Mac's saved order, then any this build knows that the Mac left out, in enum order.
    static func arranged(_ order: [SessionAgent], agents: [SessionAgent] = allCases) -> [SessionAgent] {
        guard !order.isEmpty else { return agents }
        let rank = Dictionary(uniqueKeysWithValues: order.enumerated().map { ($1, $0) })
        return agents.enumerated().sorted { left, right in
            let leftRank = rank[left.element].map { $0 * agents.count } ?? order.count * agents.count + left.offset
            let rightRank = rank[right.element].map { $0 * agents.count } ?? order.count * agents.count + right.offset
            return leftRank < rightRank
        }.map(\.element)
    }
}
