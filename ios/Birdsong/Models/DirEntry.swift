import Foundation

/// One child of a folder on the Mac.
struct DirEntry: Decodable, Sendable, Hashable {
    enum Kind: String, Decodable, Sendable {
        case file, dir
    }

    let name: String
    let kind: Kind
}
