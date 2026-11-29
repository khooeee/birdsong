import Foundation

extension BirdsongClient {
    /// Spends one earned Codex reset on the Mac and returns its outcome. Call only after the user confirms.
    func useResetCredit(_ creditId: String, agent: String) async throws -> String {
        let data = try await send(request(["usage", agent, "reset-credits", creditId], method: "POST"))
        return try JSONDecoder().decode(ResetCreditReply.self, from: data).outcome
    }
}
