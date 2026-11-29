import Foundation

enum GitDiffScope: String, CaseIterable {
    case all, staged, unstaged

    var title: String { rawValue.capitalized }
}

struct GitDiffSnapshot: Decodable {
    let repositories: [GitDiffRepository]
    let errors: [String]
}

struct GitDiffRepository: Decodable {
    let root: String
    let branch: String
    let files: [GitDiffFile]
}

struct GitDiffFile: Decodable {
    let path: String
    let oldPath: String?
    let status: String
    let additions: Int
    let deletions: Int
    let binary: Bool
    let untracked: Bool

    var displayPath: String {
        oldPath.map { "\($0) → \(path)" } ?? path
    }

    var summary: String {
        let change = switch status {
        case "A": "Added"
        case "D": "Deleted"
        case "R": "Renamed"
        case "C": "Copied"
        case "U": "Unmerged"
        case "T": "Type changed"
        default: "Modified"
        }
        let label = untracked ? "Untracked" : change
        return binary ? "\(label) · Binary file" : "\(label) · +\(additions) −\(deletions)"
    }
}
