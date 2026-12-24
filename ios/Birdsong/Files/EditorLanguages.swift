import Foundation
import Runestone
import TreeSitterBashRunestone
import TreeSitterCSSRunestone
import TreeSitterGoRunestone
import TreeSitterHTMLRunestone
import TreeSitterJavaRunestone
import TreeSitterJavaScriptRunestone
import TreeSitterJSONRunestone
import TreeSitterMarkdownInlineRunestone
import TreeSitterMarkdownRunestone
import TreeSitterPythonRunestone
import TreeSitterRattleRunestone
import TreeSitterRustRunestone
import TreeSitterSwiftRunestone
import TreeSitterTOMLRunestone
import TreeSitterTSXRunestone
import TreeSitterTypeScriptRunestone
import TreeSitterYAMLRunestone

/// Tree-sitter grammars by file extension, and for code inside another language (Markdown fences, HTML scripts).
final class EditorLanguages: TreeSitterLanguageProvider, Sendable {
    static let shared = EditorLanguages()

    /// The editor's starting state for a file: highlighted when its extension has a grammar, else plain text.
    func state(text: String, fileName: String) -> TextViewState {
        guard let language = language(named: (fileName as NSString).pathExtension.lowercased()) else {
            return TextViewState(text: text)
        }
        return TextViewState(text: text, language: language, languageProvider: self)
    }

    /// Markdown and plain text read better without a gutter.
    func showsLineNumbers(fileName: String) -> Bool {
        let ext = (fileName as NSString).pathExtension.lowercased()
        return language(named: ext) != nil && !["md", "markdown", "mdx"].contains(ext)
    }

    func treeSitterLanguage(named languageName: String) -> TreeSitterLanguage? {
        language(named: languageName.lowercased())
    }

    private func language(named name: String) -> TreeSitterLanguage? {
        switch name {
        case "markdown_inline": .markdownInline
        case "md", "markdown", "mdx": .markdown
        case "js", "mjs", "cjs", "jsx", "javascript": .javaScript
        case "ts", "mts", "cts", "typescript": .typeScript
        case "tsx": .tsx
        case "json", "jsonc": .json
        case "swift": .swift
        case "py", "python": .python
        case "sh", "bash", "zsh", "shell": .bash
        case "yml", "yaml": .yaml
        case "css": .css
        case "html", "htm": .html
        case "go": .go
        case "rs", "rust": .rust
        case "rt", "rattle": .rattle
        case "antt": .antt
        case "toml": .toml
        case "java": .java
        default: nil
        }
    }
}
