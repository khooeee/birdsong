import Foundation

/// One agent's CLI on the Mac: install, versions, sign-in and how to update it.
struct AgentHealth: Decodable, Sendable, Hashable {
    let agent: String
    let name: String
    /// Absent when the CLI is not installed.
    let path: String?
    /// How the CLI was installed, e.g. "Homebrew cask claude-code".
    let source: String?
    let version: String?
    let latestVersion: String?
    /// Absent when the installed and latest versions could not be compared.
    let updateAvailable: Bool?
    /// The ACP adapter bundled with Birdsong, for agents that use one.
    let adapterVersion: String?
    let signIn: AgentSignIn
    /// What Update runs on the Mac; absent when Birdsong cannot update this install.
    let updateCommand: String?
    /// Run in a terminal on the Mac to sign in.
    let loginCommand: String
}
