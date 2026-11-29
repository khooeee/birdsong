# TextMate grammars and theme

The file editor highlights code with these TextMate files. They are copied unchanged, except that
`quietlight.json` had its comments and trailing commas removed so it parses as strict JSON.

- Every `*.tmLanguage.json` except Kotlin, and `quietlight.json`: [VS Code](https://github.com/microsoft/vscode) 1.148.0,
  `extensions/*/syntaxes` and `extensions/theme-quietlight`. MIT, see `vscode-LICENSE.txt`.
- `kotlin.tmLanguage.json`: [fwcd/vscode-kotlin](https://github.com/fwcd/vscode-kotlin). MIT, see `kotlin-LICENSE.txt`.

`languages.json` registers each grammar under its file name, so grammars that include another (Markdown code
fences, YAML versions, Python regexps) find it by scope name.
