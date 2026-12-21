import Foundation

/// Where an agent shows its own usage.
struct UsagePage: Decodable, Sendable, Hashable {
    let url: URL
    let label: String?
    /// How to reach the numbers once the page is open.
    let hint: String?
}
