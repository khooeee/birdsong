extension [RemoteTurn] {
    /// Replaces the turn with the same id, or adds it at the end. False when nothing changed.
    mutating func merge(_ turn: RemoteTurn) -> Bool {
        guard let index = firstIndex(where: { $0.id == turn.id }) else {
            append(turn)
            return true
        }
        guard self[index] != turn else { return false }
        self[index] = turn
        return true
    }
}
