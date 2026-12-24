import type { StringStream } from "@codemirror/language";
import type { RattleState } from "./RattleState";

const KEYWORDS = new Set(("as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod "
  + "move mut pub ref return self static struct super trait type union unsafe use where while yield").split(" "));
const PRIMITIVES = new Set(("bool char str f32 f64 i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize").split(" "));
const CONTRACTS = new Set(["requires", "ensures", "panics_only_if", "total_if"]);
/** These also begin a contract, but are likely names too. */
const CONTRACTS_OR_NAMES = new Set(["always", "canceled", "spec"]);

/** Plain names in most places, and keywords only before this. */
const KEYWORDS_BEFORE = new Map([
  ["asm", /^\s+fn\b/],
  ["safe", /^\s+fn\b/],
  ["final", /^\s+(?:fn|unsafe|const|async|extern)\b/],
  ["default", /^\s+(?:fn|unsafe|const|async|type|impl)\b/],
  ["pin", /^\s+(?:mut|const|self)\b/],
  ["do", /^\s*\{/],
  ["finally", /^\s*(?:\{|$)/],
  ["level", /^\s+(?!as\b|in\b)[a-z_]\w*\s*[,>]/],
  ["logic", /^\s+(?!as\b|in\b)[a-z_]\w*/],
]);

/** After these, `ghost` or a word that is likely a name is one, as in `if always {` and `mod spec {`. */
const NAME_FOLLOWS = /(?:\b(?:if|while|match|in|for|mod|struct|enum|union|trait|impl|fn|let|mut|return)|::|[=&|!<>+*(,.])\s*$/;
const CONTRACT_BODY = /^\*?\s*(?:[\w-]+\s*){0,2}\{(?![-!])/;
const GHOST_BODY = /^\s*(?:[\w'-]+\s*)?(?:\{|[:=]\s*(?:\{|$))/;

/** Highlight tag for the word just read, and note when AnTT comes next. */
export function rattleWord(word: string, stream: StringStream, state: RattleState): string | null {
  const before = stream.string.slice(0, stream.start);
  const after = stream.string.slice(stream.pos);
  if (state.awaitsAntt) return "propertyName";
  if (startsAntt(word, before, after)) {
    state.awaitsAntt = word === "ghost" ? "ghost" : "contract";
    if (word === "prove") stream.eat("!");
    return "keyword";
  }
  if (KEYWORDS.has(word) || KEYWORDS_BEFORE.get(word)?.test(after)) return "keyword";
  if (word === "true" || word === "false") return "bool";
  if (PRIMITIVES.has(word)) return "typeName";
  if (/\bfn\s+$/.test(before)) return "variableName.function";
  if (/^!\s*[([{]/.test(after)) {
    stream.eat("!");
    return "variableName.function";
  }
  const isCall = /^\s*(?:::\s*<.*>\s*)?\(/.test(after);
  if (/(?:^|[^.])\.\s*$/.test(before)) return isCall ? "propertyName.function" : "propertyName";
  if (/^[A-Z]/.test(word)) return /^[A-Z][A-Z\d_]+$/.test(word) ? null : "typeName";
  if (isCall) return "variableName.function";
  return after.startsWith("::") ? "namespace" : null;
}

function startsAntt(word: string, before: string, after: string): boolean {
  if (word === "prove") return /^!\s*\{/.test(after);
  if (word === "for") return /^\s*"[^"]*"\s*\{/.test(after);
  if (CONTRACTS.has(word)) return CONTRACT_BODY.test(after);
  if (NAME_FOLLOWS.test(before)) return false;
  return word === "ghost" ? GHOST_BODY.test(after) : CONTRACTS_OR_NAMES.has(word) && CONTRACT_BODY.test(after);
}
