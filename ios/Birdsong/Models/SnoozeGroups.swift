extension Sequence where Element == Session {
    var snoozeGroups: [String] {
        let names: [String] = compactMap { session in
            guard case let .manual(group)? = session.snooze?.trigger else { return nil }
            return group
        }
        return Set(names).sorted { $0.localizedStandardCompare($1) == .orderedAscending }
    }
}
