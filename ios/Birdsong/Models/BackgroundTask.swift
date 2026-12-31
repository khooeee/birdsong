import Foundation

/// A command or monitor the session's agent left running; finished ones stay listed until the next message.
struct BackgroundTask: Decodable, Sendable, Hashable, Identifiable {
    enum State: String, Decodable, Sendable {
        case running, completed, failed, stopped, expired
    }

    enum Kind: String, Decodable, Sendable {
        case monitor
    }

    let id: String
    let name: String
    let state: State
    let startedAt: Double
    let endedAt: Double?
    /// The agent can stop it.
    let canStop: Bool
    let hasOutput: Bool
    let kind: Kind?
    let target: String?
    let webSocket: Bool?
    let expiresAt: Double?

    var isRunning: Bool { state == .running }
    var displayName: String { kind == .monitor ? "Watching: \(name)" : name }

    /// What a monitor watches, above its status line.
    var subtitle: String {
        guard let target, !target.isEmpty else { return status }
        return "\(target)\n\(status)"
    }

    /// "Running · 2m 14s", plus time left for monitors with a time limit.
    var status: String {
        let label = switch state {
        case .running: "Running"
        case .completed: "Finished"
        case .failed: "Failed"
        case .stopped: "Stopped"
        case .expired: "Time limit reached"
        }
        let now = Date.now.timeIntervalSince1970 * 1000
        let end = endedAt ?? now
        let elapsed = "\(label) · \(Self.formatDuration(end - startedAt))"
        guard state == .running, let expiresAt else { return elapsed }
        return "\(elapsed) · \(Self.formatDuration(expiresAt - now)) left"
    }

    private static func formatDuration(_ ms: Double) -> String {
        let ran = Duration.seconds(max(0, Int(ms / 1000)))
        return ran.formatted(.units(allowed: [.hours, .minutes, .seconds], width: .narrow, maximumUnitCount: 2))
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
