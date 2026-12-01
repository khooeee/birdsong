import Foundation

extension BirdsongClient {
    /// Spends one earned Codex reset on the Mac and returns its outcome. Call only after the user confirms.
    func useResetCredit(_ creditId: String, agent: String) async throws -> String {
        let request = config.request(["usage", agent, "reset-credits", creditId], method: "POST")
        return try await sendJSON(request, as: ResetCreditReply.self).outcome
    }
}
