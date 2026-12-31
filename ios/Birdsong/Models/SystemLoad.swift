import Foundation

/// The Mac's CPU and memory use over the last few seconds.
struct SystemLoad: Decodable, Sendable, Equatable {
    /// How close the Mac is to slowing down.
    enum Level: String, Decodable, Sendable { case normal, high, critical }

    struct CPU: Decodable, Sendable, Equatable {
        let percent: Int
        let level: Level
    }

    struct Memory: Decodable, Sendable, Equatable {
        let percent: Int
        let level: Level
        let usedBytes: Int64
        let totalBytes: Int64
    }

    /// One line of the breakdown: a session with everything its agent started, Birdsong itself, or everything else.
    struct Row: Decodable, Sendable, Equatable {
        /// Only for a session.
        let sessionId: String?
        let title: String
        /// Share of the whole Mac.
        let cpuPercent: Int
        let memoryBytes: Int64
    }

    let cpu: CPU
    let memory: Memory
    /// Sessions, busiest first, then Birdsong and everything else.
    let rows: [Row]
}
