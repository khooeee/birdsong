import Foundation

/// The question card's answers while the user fills them in: picked option values by field key, and typed text by
/// form key (text, number and Other fields).
struct QuestionDraft {
    var picks: [String: [String]] = [:]
    var texts: [String: String] = [:]

    /// What the card offers to pick: the field's options, Yes and No for a yes/no, or nil for a typed answer.
    static func options(for field: AgentQuestion.Field) -> [AgentQuestion.Option]? {
        if field.kind == "boolean" {
            return [.init(value: "true", label: "Yes", description: nil), .init(value: "false", label: "No", description: nil)]
        }
        return field.kind == "choice" ? field.options ?? [] : nil
    }

    /// Show the field's question as the prompt, with the form message as a fallback.
    static func heading(for field: AgentQuestion.Field, message: String) -> (chip: String?, prompt: String, context: String?) {
        let texts = [field.title, field.description].compactMap { $0?.trimmingCharacters(in: .whitespacesAndNewlines) }
            .filter { !$0.isEmpty }.sorted { $0.count < $1.count }
        let message = message.trimmingCharacters(in: .whitespacesAndNewlines)
        let prompt = texts.last ?? message
        let chip = texts.first.flatMap { $0 == prompt ? nil : $0 }
        let context = message.isEmpty || message == prompt || message == chip ? nil : message
        return (chip, prompt, context)
    }

    private func typed(_ key: String?) -> String? {
        guard let key, let text = texts[key]?.trimmingCharacters(in: .whitespacesAndNewlines), !text.isEmpty else { return nil }
        return text
    }

    /// The reply the agent receives; blank fields are left out.
    func content(for fields: [AgentQuestion.Field]) -> [String: BirdsongClient.QuestionValue] {
        var content: [String: BirdsongClient.QuestionValue] = [:]
        for field in fields {
            let picked = picks[field.key] ?? []
            switch field.kind {
            case "choice":
                let other = typed(field.otherKey)
                if let key = field.otherKey, let other { content[key] = .text(other) }
                if !picked.isEmpty {
                    content[field.key] = field.multiple == true ? .texts(picked) : .text(picked[0])
                } else if other != nil, let value = field.otherValue, field.multiple != true {
                    content[field.key] = .text(value)
                }
            case "boolean":
                if let pick = picked.first { content[field.key] = .flag(pick == "true") }
            case "text":
                if let text = typed(field.key) { content[field.key] = .text(text) }
            case "number", "integer":
                if let text = typed(field.key), let number = Double(text), number.isFinite,
                   field.kind != "integer" || number.rounded(.towardZero) == number {
                    content[field.key] = .number(number)
                }
            default:
                break
            }
        }
        return content
    }

    /// Every required field has an answer: a value, or for a choice the user's own words.
    func isAnswered(_ fields: [AgentQuestion.Field]) -> Bool {
        let content = content(for: fields)
        return fields.allSatisfy { field in
            content[field.key] != nil || field.otherKey.map { content[$0] != nil } == true
                || (field.required != true && typed(field.key) == nil)
        }
    }
}
