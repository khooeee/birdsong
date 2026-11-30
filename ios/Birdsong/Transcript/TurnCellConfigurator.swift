import UIKit

/// Fills a transcript row: the prompt, a steer, or the reply.
@MainActor
enum TurnCellConfigurator {
    static func configure(_ cell: TranscriptPromptCell, turn: RemoteTurn, kind: TranscriptScrollAnchor.Row.Kind) {
        switch kind {
        case .prompt:
            cell.configure(text: turn.user, queued: turn.queued == true)
        case .steer(let index):
            cell.configure(text: turn.steers?[index] ?? "", queued: false)
        case .reply:
            break
        }
    }

    /// What Copy puts on the pasteboard.
    static func copyText(_ turn: RemoteTurn, kind: TranscriptScrollAnchor.Row.Kind) -> String? {
        switch kind {
        case .prompt: return turn.user
        case .steer(let index): return turn.steers?[index]
        case .reply: return turn.assistant
        }
    }
}
