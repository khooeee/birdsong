import Foundation

/// The agent's predicted next prompt. Each prediction has a new id, so the composer fills once per prediction.
struct PromptSuggestion: Decodable, Sendable, Hashable {
    let id: String
    let text: String
}
