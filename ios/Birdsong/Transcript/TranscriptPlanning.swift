import Foundation

/// Serializes Plan controls on this phone. The Mac also checks the plan and mode on every request.
@MainActor
final class TranscriptPlanning {
    private let client: BirdsongClient
    private let sessionId: String
    private var submittedPlanId: String?
    private(set) var busy = false
    var onUpdate: (() -> Void)?
    var onError: ((Error) -> Void)?

    init(client: BirdsongClient, sessionId: String) {
        self.client = client
        self.sessionId = sessionId
    }

    func buildableTurnId(session: Session, turns: [RemoteTurn]) -> String? {
        guard !busy, session.planActive == true, session.status == .ready || session.status == .idle,
              let turn = turns.last(where: { $0.nonAgent != true }), turn.status == .complete,
              let plan = turn.plan, plan.agentSessionId == session.agentSessionId,
              plan.eventId != submittedPlanId else { return nil }
        return turn.id
    }

    func setMode(_ active: Bool) {
        perform { try await self.client.setPlanMode(active, sessionId: self.sessionId) }
    }

    func build(_ plan: RemoteTurn.Plan) {
        perform {
            try await self.client.buildPlan(plan.eventId, sessionId: self.sessionId)
            self.submittedPlanId = plan.eventId
        }
    }

    private func perform(_ operation: @escaping () async throws -> Void) {
        guard !busy else { return }
        busy = true
        onUpdate?()
        Task {
            defer {
                busy = false
                onUpdate?()
            }
            do { try await operation() } catch { onError?(error) }
        }
    }
}
