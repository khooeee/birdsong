import Runestone

extension TreeSitterIndentationScopes {
    /// The scopes TreeSitterLanguages uses for Rust, whose node names the Rattle grammar keeps.
    static var rattle: TreeSitterIndentationScopes {
        TreeSitterIndentationScopes(
            indent: [
                "mod_item",
                "struct_item",
                "enum_item",
                "impl_item",
                "for_expression",
                "struct_expression",
                "match_expression",
                "tuple_expression",
                "match_arm",
                "match_block",
                "if_let_expression",
                "call_expression",
                "assignment_expression",
                "arguments",
                "block",
                "where_clause",
                "use_list",
            ],
            outdent: ["}"]
        )
    }
}
