import Foundation

extension BirdsongClient {
    private struct PlanModeBody: Encodable { let active: Bool }
    private struct BuildPlanBody: Encodable { let eventId: String }
    private struct PlanActionReply: Decodable { let ok: Bool }

    func planningAgents() async throws -> Set<SessionAgent> {
        let kinds = try await sendJSON(config.request(["agents", "planning"]), as: [String].self)
        return Set(kinds.compactMap(SessionAgent.init(rawValue:)))
    }

    func setPlanMode(_ active: Bool, sessionId: String) async throws {
        let request = try config.jsonRequest(["sessions", sessionId, "plan-mode"], body: PlanModeBody(active: active))
        _ = try await sendJSON(request, as: PlanActionReply.self)
    }

    func buildPlan(_ eventId: String, sessionId: String) async throws {
        let request = try config.jsonRequest(["sessions", sessionId, "build-plan"], body: BuildPlanBody(eventId: eventId))
        _ = try await sendJSON(request, as: PlanActionReply.self)
    }
}
