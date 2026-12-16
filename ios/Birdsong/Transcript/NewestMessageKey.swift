extension [RemoteTurn] {
    /// Changes when a prompt, steer or reply arrives or a turn ends, but not as a reply streams. Nil with no turns.
    var newestMessageKey: String? {
        guard let newest = last else { return nil }
        // Queued prompts wait below the turn that is still replying.
        let active = last { $0.queued != true } ?? newest
        let reply = active.assistantEventId ?? (active.assistant == nil ? "" : "reply")
        return "\(newest.id):\(active.id):\(active.steers?.count ?? 0):\(reply):\(active.status.rawValue)"
    }
}
