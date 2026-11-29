import Foundation

struct GitFilePatch: Decodable {
    let hunks: [Hunk]
    let note: String?

    struct Hunk: Decodable {
        let heading: String
        let lines: [Line]
    }

    struct Line: Decodable {
        enum Kind: String, Decodable {
            case context, added, removed, note
        }

        let kind: Kind
        let text: String
        let oldLine: Int?
        let newLine: Int?
    }
}
