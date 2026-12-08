import Foundation

/// A tool call waiting for the user's approval while the Mac's agent permissions are set to Ask.
struct PermissionRequest: Decodable, Sendable, Hashable {
    /// One of the agent's own choices. `kind` is allow_once, allow_always, reject_once or reject_always.
    struct Option: Decodable, Sendable, Hashable {
        let optionId: String
        let name: String
        let kind: String
    }

    let requestId: String
    /// What the agent wants to do, such as "git push" or "Edit src/app.ts".
    let title: String
    /// The command it runs, or the files it changes.
    let detail: String?
    let options: [Option]
}
