import Foundation

extension Collection<String> {
    /// Whether a tag list holds a tag. Tags ignore case, as on the Mac.
    func containsTag(_ tag: String) -> Bool {
        contains { $0.lowercased() == tag.lowercased() }
    }
}

extension Sequence<Session> {
    /// Every tag on the sessions, once each ignoring case, in alphabetical order.
    var tagsInUse: [String] {
        var seen = Set<String>()
        return flatMap { $0.tags ?? [] }
            .filter { seen.insert($0.lowercased()).inserted }
            .sorted { $0.localizedCaseInsensitiveCompare($1) == .orderedAscending }
    }
}
