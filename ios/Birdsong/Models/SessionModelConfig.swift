import Foundation

/// The agent's current model, reasoning effort and speed, as display names.
struct SessionModelConfig: Decodable, Sendable, Hashable {
    let model: String?
    let effort: String?
    /// Nil when the model has no speeds to choose from, and from older Macs.
    let speed: String?
    /// A speed above the standard one, which costs more.
    let faster: Bool?

    var isEmpty: Bool { model == nil && effort == nil && speed == nil }
}
