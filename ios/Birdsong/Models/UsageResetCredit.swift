import Foundation

/// An earned reset the Mac's account can spend now to restore its usage limits.
struct UsageResetCredit: Decodable, Sendable, Hashable {
    let id: String
    let title: String
    /// Epoch ms when the reset expires.
    let expiresAt: Double
}
