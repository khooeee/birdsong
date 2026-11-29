import Foundation

/// The message for a reset that spent no credit, or nil when the reset went through.
enum ResetOutcomeText {
    static func message(for outcome: String) -> String? {
        switch outcome {
        case "reset": return nil
        case "nothingToReset": return "No limit is eligible for a reset right now."
        case "noCredit": return "No reset credits are left to use."
        case "alreadyRedeemed": return "That reset was already used."
        default: return "Unexpected reset result: \(outcome)"
        }
    }
}
