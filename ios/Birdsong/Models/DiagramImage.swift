import Foundation

/// A diagram drawn by the desktop: a PNG, and its size in points at normal zoom, where text is 16 points.
struct DiagramImage: Decodable, Sendable {
    let png: Data
    let width: Double
    let height: Double
}
