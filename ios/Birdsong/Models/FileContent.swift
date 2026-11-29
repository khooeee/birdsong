import Foundation

/// A Mac file as the editor can show it; `mtimeMs` guards later saves against edits made since.
enum FileContent: Decodable, Sendable {
    case text(String, mtimeMs: Double)
    case image(Data)
    case binary(size: Int64)
    case tooLarge(size: Int64)
    case missing

    private enum CodingKeys: String, CodingKey {
        case kind, text, dataUrl, mtimeMs, size
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        switch try container.decode(String.self, forKey: .kind) {
        case "text":
            self = .text(try container.decode(String.self, forKey: .text), mtimeMs: try container.decode(Double.self, forKey: .mtimeMs))
        case "image":
            // A `data:<type>;base64,<bytes>` URL.
            let url = try container.decode(String.self, forKey: .dataUrl)
            let base64 = url.split(separator: ",", maxSplits: 1).last.map(String.init) ?? ""
            self = .image(Data(base64Encoded: base64) ?? Data())
        case "binary":
            self = .binary(size: try container.decode(Int64.self, forKey: .size))
        case "tooLarge":
            self = .tooLarge(size: try container.decode(Int64.self, forKey: .size))
        default:
            self = .missing
        }
    }
}
