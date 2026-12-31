import Foundation

extension BirdsongClient {
    /// Mermaid source drawn by the Mac as desktop shows it, `scale` pixels to a point or fewer when it is very large.
    /// Throws a 422 `ServerError` when the source has a mistake; Macs without `POST /diagrams` throw a 404.
    func diagram(_ source: String, dark: Bool, scale: Double) async throws -> DiagramImage {
        if demo != nil {
            guard let image = DemoDiagram.image(for: source, dark: dark) else { throw ServerError(status: 422, body: Data()) }
            return image
        }
        struct Body: Encodable { let source: String; let theme: String; let scale: Double }
        let body = Body(source: source, theme: dark ? "dark" : "light", scale: scale)
        return try await sendJSON(config.jsonRequest(["diagrams"], body: body), as: DiagramImage.self)
    }
}
