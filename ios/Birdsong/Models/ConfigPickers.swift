import Foundation

/// What the model, effort and speed pickers offer, from `GET /sessions/:id/config`.
struct ConfigPickers: Decodable, Sendable {
    let options: [ConfigOption]
    let modelConfig: SessionModelConfig?
}
