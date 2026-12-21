import UIKit

/// "Login expires in 28 days · Jan 19" for an agent's login in Usage, orange within a week of ending and red within a day.
enum UsageSignInText {
    private static let minute = 60.0
    private static let hour = 60 * minute
    private static let day = 24 * hour

    static func text(_ signIn: AgentSignIn?, now: Date = .now) -> (text: String, color: UIColor)? {
        switch signIn?.state {
        case "signedOut": return ("Signed out", .systemRed)
        case "signedIn": break
        default: return nil
        }
        guard let endsAt = signIn?.endsAt else { return ("Signed in · Expiry unknown", .secondaryLabel) }
        let at = Date(timeIntervalSince1970: endsAt / 1000)
        let left = at.timeIntervalSince(now)
        var style = Date.FormatStyle().month(.abbreviated).day()
        if left < 2 * day { style = style.hour().minute() }
        let when = at.formatted(style)
        if left <= 0 { return ("Login expired \(when)", .systemRed) }
        let color: UIColor = left <= day ? .systemRed : left <= 7 * day ? .systemOrange : .secondaryLabel
        return ("Login expires in \(timeLeft(left)) · \(when)", color)
    }

    private static func timeLeft(_ seconds: TimeInterval) -> String {
        let days = Int(seconds / day)
        if days >= 2 { return "\(days) days" }
        let hours = Int(seconds / hour)
        if hours >= 2 { return "\(hours) hours" }
        let minutes = max(1, Int((seconds / minute).rounded(.up)))
        return minutes == 1 ? "1 minute" : "\(minutes) minutes"
    }
}
