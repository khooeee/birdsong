import type { StringStream } from "@codemirror/language";

/** What AnTT carries from one line to the next: how many `{- … -}` comments are open. */
export interface AnttState { anttCommentDepth: number }

const KEYWORDS = new Set(("data record where module mutual deriving use mod pub package unfoldable abbrev axiom unfold open "
  + "unfolding ruleset let in do elim as infix infixl infixr Type coe fcoe tcoe hcom com λ").split(" "));
/** Names everywhere except where they begin a declaration. */
const DECLARATION_WORDS = new Set(["from", "instance", "instances", "pattern"]);
const SIGNS = new Set(["→", "×", ":", "=", "↦", "|", "_", "..", "[", "]"]);

/** Anything but blanks and delimiters makes a name, so `a→b` and `loop-text` are one name each. */
const NAME = /^[^\s"(),.;@{}«»⦃⦄]+/;
const NUMERAL = /^(?:0x[\da-fA-F]+|0o[0-7]+|0b[01]+|\d+)(?:_[\da-fA-F]+)*$/;
const BYTE = /^b'(?:\\x[\da-fA-F]{2}|\\.|[^'\\])'(?![^\s"(),.;@{}«»⦃⦄])/;
const DECLARATION_START = /^\s*(?:(?:pub|instance|pattern|unfoldable|abbrev|axiom)\s+)*$/;
const DECLARATION_WORD_START = /(?:^|\{|(?:^|\s)let)\s*(?:(?:pub|instance|pattern|unfoldable|abbrev|axiom)\s+)*$/;

/** Reads one token of AnTT, the proof language of `.antt` files and Rattle contracts, and returns its highlight tag. */
export function anttToken(stream: StringStream, state: AnttState): string | null {
  if (state.anttCommentDepth) return blockComment(stream, state);
  if (stream.eatSpace()) return null;
  if (stream.match("{-")) {
    state.anttCommentDepth = 1;
    return blockComment(stream, state);
  }
  if (stream.match("--")) {
    stream.skipToEnd();
    return "comment";
  }
  if (stream.match(/^"(?:[^"\\]|\\.)*"?/)) return "string";
  if (stream.match(BYTE)) return "number";
  if (stream.match("{!") || stream.match("!}")) return "invalid";
  if (stream.match(/^«[^\s«»]+»/)) return null;
  const before = stream.string.slice(0, stream.pos);
  const name = stream.match(NAME) as RegExpMatchArray | null;
  if (name) return nameTag(name[0], before, stream.string.slice(stream.pos));
  if (!stream.match("..")) stream.next();
  return null;
}

function blockComment(stream: StringStream, state: AnttState): string {
  while (state.anttCommentDepth && !stream.eol()) {
    if (stream.match("{-")) state.anttCommentDepth++;
    else if (stream.match("-}")) state.anttCommentDepth--;
    else stream.next();
  }
  return "comment";
}

function nameTag(name: string, before: string, after: string): string | null {
  const isType = /^[A-Zℕℤℚℝ𝕀𝔽]/u.test(name);
  if (before.endsWith(".")) return isType ? "typeName" : "propertyName";
  const isQualifier = /^\.[^\s"(),.;@{}»⦃⦄]/.test(after);
  if (KEYWORDS.has(name) && (!isQualifier || name === "package")) return "keyword";
  if (DECLARATION_WORDS.has(name) && DECLARATION_WORD_START.test(before) && /^\s+(?![:=](?:\s|$))\S/.test(after)) {
    return "keyword";
  }
  if (SIGNS.has(name)) return "operator";
  if (name.startsWith("?")) return "invalid";
  if (NUMERAL.test(name)) return "number";
  if (isType) return "typeName";
  if (!/[\p{L}\p{N}_]/u.test(name)) return "operator";
  const isDeclared = DECLARATION_START.test(before) && /^\s*(?:\{[^{}]*\}\s*)?:(?:\s|$)/.test(after);
  return isDeclared ? "variableName.function" : null;
}
