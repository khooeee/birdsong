import Foundation

struct SessionBookmarkSnapshot: Decodable, Sendable {
    let bookmarks: [MessageBookmark]
    let revision: Int
}
