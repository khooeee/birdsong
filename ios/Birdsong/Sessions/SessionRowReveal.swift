/// A row waiting to be revealed in the section the user moved it to.
struct SessionRowReveal {
    let sessionId: String
    let section: SessionListSnapshot.Section

    func landed(in snapshot: SessionListSnapshot.Data) -> Bool {
        snapshot.sectionIdentifiers.contains(section) && snapshot.itemIdentifiers(inSection: section).contains(sessionId)
    }
}
