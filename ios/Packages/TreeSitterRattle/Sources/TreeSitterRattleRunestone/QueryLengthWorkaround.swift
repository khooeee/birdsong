import Foundation
import Runestone

extension TreeSitterLanguage.Query {
    /// Reads a query from this package's `Queries` folder.
    ///
    /// Workaround: Runestone 0.5.2 tells Tree-sitter a query's length in characters, not in UTF-8 bytes, so a query with
    /// symbols like `ℕ` loses its last rules. Trailing spaces make up the difference.
    static func bundled(_ name: String) -> TreeSitterLanguage.Query? {
        guard let url = Bundle.module.url(forResource: name, withExtension: "scm", subdirectory: "Queries"),
              let query = try? String(contentsOf: url, encoding: .utf8) else { return nil }
        return .init(string: query + String(repeating: " ", count: query.utf8.count - query.count))
    }
}
