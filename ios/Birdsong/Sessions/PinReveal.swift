/// A row the user just pinned or unpinned from its long-press menu, waiting for the rail to show it in its new section.
struct PinReveal {
    let sessionId: String
    let pinned: Bool

    /// Whether `list` has the row in its new section yet.
    func landed(in list: SessionList) -> Bool {
        (pinned ? list.pinned : list.unpinned).contains { $0.id == sessionId }
    }
}
