import UIKit

/// "Login expires in 25 days · Jan 15 – 18" for an agent's login in Usage, orange within a week of ending and red within a day.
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
        guard let endsAt = signIn?.endsAt else { return ("Signed in · \(noEndDate(signIn?.expiry))", .secondaryLabel) }
        let end = Date(timeIntervalSince1970: endsAt / 1000)
        let endText = end.formatted(.dateTime.month(.abbreviated).day())
        if end <= now { return ("Login expired \(endText)", .systemRed) }
        // Count down to the first date the login could end, so signing in by then is always in time.
        let start = min(end, Date(timeIntervalSince1970: (signIn?.endsFrom ?? endsAt) / 1000))
        let left = start.timeIntervalSince(now)
        if left <= 0 { return ("Login could expire any day · By \(endText)", .systemRed) }
        let dates = start < end ? (start..<end).formatted(.interval.month(.abbreviated).day()) : endText
        let color: UIColor = left <= day ? .systemRed : left <= 7 * day ? .systemOrange : .secondaryLabel
        return ("Login expires in \(timeLeft(left)) · \(dates)", color)
    }

    private static func noEndDate(_ expiry: String?) -> String {
        switch expiry {
        case "renews": "Renews automatically"
        case "never": "Doesn't expire"
        default: "Expiry unknown"
        }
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
