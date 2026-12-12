import Foundation

/// The Mac owns the run. A delegated step's sessionId is only for opening that transcript.
struct WorkflowProgress: Decodable, Sendable, Hashable {
    struct Done: Decodable, Sendable, Hashable {
        let label: String
        let outcome: String?
        let round: Int?
        let skipped: Bool?

        var summary: String {
            let result = skipped == true ? "Skipped" : outcome ?? "Done"
            return [label, round.map { "Round \($0)" }, result].compactMap { $0 }.joined(separator: " · ")
        }
    }

    let name: String
    let step: Int
    let steps: Int
    let label: String
    let round: Int?
    let rounds: Int?
    let status: String
    let actionId: String?
    let requiresApproval: Bool?
    let error: String?
    let sessionId: String?
    let done: [Done]

    var canRetry: Bool { status == "waiting" || status == "paused" }

    var position: String {
        var text = "Step \(step) of \(steps)"
        if let round, let rounds { text += " · Round \(round) of \(rounds)" }
        return text
    }

    var statusLabel: String {
        switch status {
        case "working": "Working"
        case "waiting": "Step not finished"
        case "snoozed": "Snoozed"
        case "paused": "Paused"
        case "approval": "Waiting for approval"
        default: status
        }
    }
}
