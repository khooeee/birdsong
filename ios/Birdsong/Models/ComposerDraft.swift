/// The desktop's current draft. The revision increases whenever its text changes.
struct ComposerDraft: Decodable, Sendable {
    let text: String
    let revision: Int
}
