import Foundation

/// The demo's one diagram. No desktop is there to draw it, so `scripts/draw-demo-diagram.mjs` saves it in light and
/// dark; run that after changing `source` or how desktop draws diagrams.
enum DemoDiagram {
    static let source = """
    flowchart TD
      A[Spot a bird] --> B[Save on this phone]
      B --> C{Signal?}
      C -->|Yes| D[Sync the journal]
      C -->|No| E[Try again later]
      E --> C
    """

    /// The saved drawing, or nil for any other diagram.
    static func image(for source: String, dark: Bool) -> DiagramImage? {
        guard source == Self.source,
              let url = Bundle.main.url(forResource: dark ? "demo-diagram-dark" : "demo-diagram-light", withExtension: "json"),
              let data = try? Data(contentsOf: url)
        else { return nil }
        return try? JSONDecoder().decode(DiagramImage.self, from: data)
    }
}
