import Runestone
import TreeSitterAnTT
import TreeSitterRattle

public extension TreeSitterLanguage {
    /// Rattle source. Its contracts and ghost code hold AnTT, which the editor asks its language provider for by the name `antt`.
    static var rattle: TreeSitterLanguage {
        TreeSitterLanguage(
            tree_sitter_rattle(),
            highlightsQuery: .bundled("rattle-highlights"),
            injectionsQuery: .bundled("rattle-injections"),
            indentationScopes: .rattle
        )
    }

    /// AnTT proofs. New lines keep the indentation of the line above, which its layout rule goes by.
    static var antt: TreeSitterLanguage {
        TreeSitterLanguage(tree_sitter_antt(), highlightsQuery: .bundled("antt-highlights"))
    }
}
