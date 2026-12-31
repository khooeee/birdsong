import Foundation

/// A command the session's agent left running; finished ones stay listed until the next message.
struct BackgroundTask: Decodable, Sendable, Hashable, Identifiable {
    enum State: String, Decodable, Sendable {
        case running, completed, failed, stopped
    }

    let id: String
    let name: String
    let state: State
    let startedAt: Double
    let endedAt: Double?
    /// The agent can stop it.
    let canStop: Bool
    let hasOutput: Bool

    var isRunning: Bool { state == .running }

    /// "Running · 2m 14s", as of now.
    var status: String {
        let label = switch state {
        case .running: "Running"
        case .completed: "Finished"
        case .failed: "Failed"
        case .stopped: "Stopped"
        }
        let end = endedAt ?? Date.now.timeIntervalSince1970 * 1000
        let ran = Duration.seconds(max(0, Int((end - startedAt) / 1000)))
        return "\(label) · \(ran.formatted(.units(allowed: [.hours, .minutes, .seconds], width: .narrow, maximumUnitCount: 2)))"
    }
}

extension [BackgroundTask] {
    /// "2 background tasks running", or how many finished once none runs.
    var summary: String {
        let running = count { $0.isRunning }
        let shown = running > 0 ? running : count
        return "\(shown) background \(shown == 1 ? "task" : "tasks") \(running > 0 ? "running" : "finished")"
    }
}
