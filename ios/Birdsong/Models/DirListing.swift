import Foundation

/// A folder's children, folders first, or why the Mac couldn't read it.
enum DirListing: Decodable, Sendable {
    case entries([DirEntry])
    case failed(String)

    private enum CodingKeys: String, CodingKey {
        case entries, error
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        if let entries = try container.decodeIfPresent([DirEntry].self, forKey: .entries) {
            self = .entries(entries)
        } else {
            self = .failed(try container.decode(String.self, forKey: .error))
        }
    }
}
