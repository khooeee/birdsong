import Foundation

/// Each sample folder has one editable file. The diff compares it to the original, even after several saves.
struct DemoDocument: Sendable {
    static let name = "README.md"
    private static let original = "# Field Notes\n\nA journal for birdwatchers."
    var text = original + "\n\nRecord a sighting offline with a species, date and note."
    var revision = 1.0

    private var before: [String] { Self.original.components(separatedBy: "\n") }
    private var after: [String] { text.components(separatedBy: "\n") }

    func diff(root: String, scope: GitDiffScope) -> GitDiffSnapshot {
        let changes = after.difference(from: before)
        let file = GitDiffFile(path: Self.name, oldPath: nil, status: "M", additions: changes.insertions.count,
                               deletions: changes.removals.count, binary: false, untracked: false)
        let files = changes.isEmpty || scope == .staged ? [] : [file]
        return GitDiffSnapshot(repositories: [.init(root: root, branch: "offline", files: files)], errors: [])
    }

    func patch() -> GitFilePatch {
        let old = before, new = after
        let changes = new.difference(from: old)
        let removed = Set(changes.removals.compactMap { if case .remove(let i, _, _) = $0 { i } else { nil } })
        let added = Set(changes.insertions.compactMap { if case .insert(let i, _, _) = $0 { i } else { nil } })
        var lines: [GitFilePatch.Line] = []
        var i = 0, j = 0
        while i < old.count || j < new.count {
            if removed.contains(i) {
                lines.append(.init(kind: .removed, text: old[i], oldLine: i + 1, newLine: nil))
                i += 1
            } else if added.contains(j) {
                lines.append(.init(kind: .added, text: new[j], oldLine: nil, newLine: j + 1))
                j += 1
            } else {
                lines.append(.init(kind: .context, text: old[i], oldLine: i + 1, newLine: j + 1))
                i += 1
                j += 1
            }
        }
        let heading = "@@ -1,\(old.count) +1,\(new.count) @@"
        return GitFilePatch(hunks: [.init(heading: heading, lines: lines)], note: nil)
    }
}
