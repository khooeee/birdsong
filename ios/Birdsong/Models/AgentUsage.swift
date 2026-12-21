import Foundation

/// One agent's usage and limits, read on the Mac on request; a failed read keeps the agent with `error`.
struct AgentUsage: Decodable, Sendable, Hashable {
    let agent: String
    let name: String
    let plan: String?
    /// The CLI's login, as its own status command reports it; nil when it has none or the check failed.
    let signIn: AgentSignIn?
    let meters: [UsageMeter]
    /// Usage that is not a limit, or where the limits live instead.
    let notes: [String]
    /// Earned resets that can be spent now. Only Codex reports them.
    let resetCredits: [UsageResetCredit]?
    /// Link to the provider's usage settings.
    let page: UsagePage?
    let error: String?

    init(agent: String, name: String, error: String) {
        self.agent = agent
        self.name = name
        plan = nil
        signIn = nil
        meters = []
        notes = []
        resetCredits = nil
        page = nil
        self.error = error
    }
}
