# TextMate grammars and theme

The file editor highlights code with these TextMate files. They are copied unchanged, except that
`quietlight.json` had its comments and trailing commas removed so it parses as strict JSON.

- Every `*.tmLanguage.json` except Kotlin, Rattle and AnTT, and `quietlight.json`:
  [VS Code](https://github.com/microsoft/vscode) 1.148.0, `extensions/*/syntaxes` and
  `extensions/theme-quietlight`. MIT, see `vscode-LICENSE.txt`.
- `kotlin.tmLanguage.json`: [fwcd/vscode-kotlin](https://github.com/fwcd/vscode-kotlin). MIT, see `kotlin-LICENSE.txt`.
- `rattle.tmLanguage.json` and `antt.tmLanguage.json`:
  [rattle-foundation/vscode-rattle](https://github.com/rattle-foundation/vscode-rattle) at `ecf32de13372`. Copyright 2026
  The Rattle Foundation contributors, and Anthropic PBC for AnTT. Apache 2.0, see `rattle-LICENSE.txt`.

`languages.json` registers each grammar under its file name, so grammars that include another (Markdown code
fences, YAML versions, Python regexps) find it by scope name.
