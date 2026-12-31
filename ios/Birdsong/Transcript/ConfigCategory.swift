/// Which picker a composer pill opens: the model, its reasoning effort or its speed.
enum ConfigCategory: String, Sendable {
    case model
    case effort = "thought_level"
    case speed

    var label: String {
        switch self {
        case .model: "Model"
        case .effort: "Reasoning effort"
        case .speed: "Speed"
        }
    }
}
