import Foundation

/// Whether an agent's CLI is signed in on the Mac, as its own status command reports it.
struct AgentSignIn: Decodable, Sendable, Hashable {
    /// "signedIn", "signedOut", or "unknown" when the CLI has no status command or the check failed.
    let state: String
    /// E.g. the account, or why the check failed.
    let detail: String?
    /// Epoch ms by which the login ends and must be renewed; using the agent doesn't extend it. Only Claude Code reports it.
    let endsAt: Double?
    /// Epoch ms from which the login could end, when the CLI gives a range.
    let endsFrom: Double?
    /// "renews" when the agent renews the login itself, "never" when it doesn't expire, or nil when unknown.
    let expiry: String?
}
