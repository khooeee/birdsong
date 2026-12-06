import UIKit

/// The sign-in line for an agent's CLI, and what to run on the Mac when it isn't signed in.
@MainActor
enum AgentSignInText {
    static func labels(_ signIn: AgentSignIn, loginCommand: String) -> [UILabel] {
        let state: (String, UIColor) = switch signIn.state {
        case "signedIn": ("Signed in", .label)
        case "signedOut": ("Not signed in", .systemRed)
        default: ("Sign-in unknown", .secondaryLabel)
        }
        let line = [state.0, signIn.detail].compactMap { $0 }.joined(separator: " · ")
        var labels = [UsageMeterView.label(line, style: .subheadline, color: state.1)]
        if signIn.state != "signedIn" {
            let hint = "Run \(loginCommand) in a terminal on the Mac to sign in."
            labels.append(UsageMeterView.label(hint, style: .footnote, color: .secondaryLabel))
        }
        return labels
    }
}
