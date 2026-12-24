import type { StringStream } from "@codemirror/language";
import { anttToken } from "./anttToken";
import type { RattleState } from "./RattleState";
import { rattleWord } from "./rattleWord";

const CHARACTER = /^b?'(?:[^'\\]|\\(?:x[\da-fA-F]{2}|u\{[\da-fA-F_]+\}|.))'/u;
const NUMBER = /^(?:0x[\da-fA-F_]+|0o[0-7_]+|0b[01_]+|\d[\d_]*(?:\.(?![._a-zA-Z])[\d_]*)?(?:[eE][+-]?[\d_]+)?)(?:[iu](?:8|16|32|64|128|size)|f32|f64)?/;

/** Reads one token of Rattle and returns its highlight tag. AnTT inside contracts and ghost code gets AnTT's colors. */
export function rattleToken(stream: StringStream, state: RattleState): string | null {
  if (state.anttDepth) return anttInBraces(stream, state);
  if (state.commentDepth) return blockComment(stream, state);
  if (state.stringEnd) return string(stream, state, state.stringEnd);
  if (stream.eatSpace()) return null;
  if (stream.match("//")) {
    stream.skipToEnd();
    return "comment";
  }
  if (stream.match("/*")) {
    state.commentDepth = 1;
    return blockComment(stream, state);
  }
  const quote = stream.match(/^(?:[bc]?r(#*)|[bc]?)"/) as RegExpMatchArray | null;
  if (quote) {
    state.stringEnd = `"${quote[1] ?? ""}`;
    state.isRawString = quote[1] !== undefined;
    return string(stream, state, state.stringEnd);
  }
  if (state.attributeDepth || stream.match(/^#!?(?=\[)/)) return attribute(stream, state);
  if (stream.match(CHARACTER)) return "string";
  if (stream.match(/^'[\p{L}_][\p{L}\p{N}_]*/u)) return "labelName";
  if (stream.match(NUMBER)) return "number";
  const word = stream.match(/^(?:r#)?[\p{L}_][\p{L}\p{N}_]*/u) as RegExpMatchArray | null;
  if (word) return rattleWord(word[0], stream, state);
  bracketOrSign(stream, state);
  return null;
}

function anttInBraces(stream: StringStream, state: RattleState): string | null {
  if (!state.anttCommentDepth) {
    if (stream.match(/^\{(?![-!])/)) {
      state.anttDepth++;
      state.indents.push(stream.indentation());
      return null;
    }
    if (stream.eat("}")) {
      state.anttDepth--;
      state.indents.pop();
      if (!state.anttDepth && !(state.awaitsAntt === "ghost" && stream.match(/^\s*=/, false))) state.awaitsAntt = null;
      return null;
    }
  }
  return anttToken(stream, state);
}

function blockComment(stream: StringStream, state: RattleState): string {
  while (state.commentDepth && !stream.eol()) {
    if (stream.match("/*")) state.commentDepth++;
    else if (stream.match("*/")) state.commentDepth--;
    else stream.next();
  }
  return "comment";
}

function string(stream: StringStream, state: RattleState, end: string): string {
  while (!stream.eol()) {
    if (stream.match(end)) {
      state.stringEnd = null;
      break;
    }
    if (stream.next() === "\\" && !state.isRawString) stream.next();
  }
  return "string";
}

function attribute(stream: StringStream, state: RattleState): string {
  const next = stream.next();
  if (next === "[") state.attributeDepth++;
  else if (next === "]") state.attributeDepth--;
  else stream.eatWhile(/[^[\]"\s]/);
  return "meta";
}

function bracketOrSign(stream: StringStream, state: RattleState): void {
  const next = stream.next() ?? "";
  if (next === "{" && state.awaitsAntt) state.anttDepth = 1;
  if ("([{".includes(next)) state.indents.push(stream.indentation());
  else if (")]}".includes(next)) state.indents.pop();
  if (";,)".includes(next)) state.awaitsAntt = null;
}
