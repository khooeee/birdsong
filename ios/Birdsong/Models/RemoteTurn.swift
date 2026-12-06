import Foundation

/// One prompt, any mid-turn steering messages, and its reply, trimmed by the desktop to what a phone shows.
struct RemoteTurn: Decodable, Sendable, Hashable, Identifiable {
    enum Status: String, Decodable, Sendable {
        case running, complete, stopped
    }

    struct Plan: Decodable, Sendable, Hashable {
        let eventId: String
        let agentSessionId: String
    }

    let id: String
    let at: Double
    let status: Status
    let user: String
    let userEventId: String?
    let agentStarted: Bool?
    let queued: Bool?
    let assistant: String?
    let assistantEventId: String?
    let plan: Plan?
    /// Shell commands, voice turns and Continue with dividers do not supersede an agent's plan.
    let nonAgent: Bool?
    /// Continue with moved the session to another agent here; `user` names it and Turn Details shows the brief.
    let handoff: Bool?
    /// Mid-turn steering messages, in order. Absent when the turn has none.
    let steers: [String]?
    let steerEventIds: [String]?
    /// "Thinking" for the whole running turn. The transcript shimmers it instead of showing tool titles.
    let activity: String?
    /// Saved image names a turn's tools returned, aggregated like the reply on desktop; fetch bytes with `BirdsongClient.imageData`.
    let imageNames: [String]?
}
