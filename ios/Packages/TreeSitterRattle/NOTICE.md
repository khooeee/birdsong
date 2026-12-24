# Rattle and AnTT grammars

Generated Tree-sitter parsers and their highlight queries, from
[christopherkarani/rattle-editors](https://github.com/christopherkarani/rattle-editors) at `914161051ab6`. They are
copied here because that repository has no Swift package.

- `Sources/TreeSitterRattle/src` and `Queries/rattle-*.scm`: `tree-sitter-rattle`, unchanged. MIT, see
  `rattle-editors-LICENSE.txt`. It builds on [tree-sitter-rust](https://github.com/tree-sitter/tree-sitter-rust), MIT,
  see `tree-sitter-rust-LICENSE.txt`.
- `Sources/TreeSitterAnTT/src` and `Queries/antt-highlights.scm`: `tree-sitter-antt`, itself a copy of
  `antt/editors/tree-sitter` in [anthropics/rattle](https://github.com/anthropics/rattle). Copyright 2026 Anthropic PBC,
  Apache 2.0, see `antt-LICENSE.txt`. Two changes: `parser.c` is regenerated for the older parser format Runestone reads,
  and the query leaves out one rule, as its header explains.

To update, copy the files again, then regenerate AnTT's parser from its `src/grammar.json`:

```sh
npx tree-sitter-cli@0.25.10 generate --abi 14 src/grammar.json
```
