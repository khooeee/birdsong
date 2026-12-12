import Foundation

/// A question an agent waits on, as one form: Claude's AskUserQuestion, Codex's request_user_input, Grok's
/// ask_question, or an MCP server's form. The user answers each field, or skips the whole question.
struct AgentQuestion: Decodable, Sendable, Hashable {
    /// One thing the agent asks for: a pick from options, or a value the user types.
    struct Field: Decodable, Sendable, Hashable {
        /// choice, text, number, integer or boolean.
        let key: String
        let kind: String
        /// A short label or the question; agents use either slot.
        let title: String?
        let description: String?
        let options: [Option]?
        /// For a choice: the user can pick several.
        let multiple: Bool?
        /// For a choice: the form key of a text field that takes an answer in the user's own words.
        let otherKey: String?
        /// For a choice: the option the agent expects picked when the user types their own answer.
        let otherValue: String?
        let required: Bool?
    }

    /// `value` is what the agent receives.
    struct Option: Decodable, Sendable, Hashable {
        let value: String
        let label: String
        let description: String?
    }

    let requestId: String
    /// The question itself, or a heading when there are several.
    let message: String
    /// One step each, in the agent's order.
    let fields: [Field]
}
