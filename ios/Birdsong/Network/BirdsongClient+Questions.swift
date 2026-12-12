import Foundation

extension BirdsongClient {
    /// One answer in a question's reply: picked options or typed text, a number, or a yes/no.
    enum QuestionValue: Encodable, Sendable {
        case text(String), texts([String]), number(Double), flag(Bool)

        func encode(to encoder: any Encoder) throws {
            var container = encoder.singleValueContainer()
            switch self {
            case .text(let value): try container.encode(value)
            case .texts(let value): try container.encode(value)
            case .number(let value): try container.encode(value)
            case .flag(let value): try container.encode(value)
            }
        }
    }

    private struct Reply: Encodable { let action: String; let content: [String: QuestionValue]? }
    private struct QuestionBody: Encodable { let requestId: String; let reply: Reply }
    private struct QuestionResult: Decodable { let ok: Bool }

    /// Answer the question a session waits on, with values by form key.
    func answerQuestion(_ content: [String: QuestionValue], requestId: String, sessionId: String) async throws {
        try await sendQuestion(Reply(action: "accept", content: content), requestId: requestId, sessionId: sessionId)
    }

    /// Tell the agent the user skipped its question.
    func skipQuestion(requestId: String, sessionId: String) async throws {
        try await sendQuestion(Reply(action: "decline", content: nil), requestId: requestId, sessionId: sessionId)
    }

    private func sendQuestion(_ reply: Reply, requestId: String, sessionId: String) async throws {
        let body = QuestionBody(requestId: requestId, reply: reply)
        let request = try config.jsonRequest(["sessions", sessionId, "question"], body: body)
        _ = try await sendJSON(request, as: QuestionResult.self)
    }
}
