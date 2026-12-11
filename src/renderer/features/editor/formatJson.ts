const SPACE = /[ \t\r\n]*/y;
const STRING = /"[^"\\\u0000-\u001f]*(?:\\(?:["\\/bfnrt]|u[\da-fA-F]{4})[^"\\\u0000-\u001f]*)*"/y;
const LITERAL = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/y;

/**
 * JSON text indented by 2 spaces, or on one line. Only the whitespace between tokens changes: a round trip through
 * JSON.parse would round large numbers, reorder numeric keys and drop duplicate ones. Throws where the JSON is invalid.
 */
export function formatJson(text: string, pretty: boolean): string {
  let at = 0;
  let out = "";

  const fail = (): never => {
    const lines = text.slice(0, at).split("\n");
    throw new Error(`Invalid JSON at line ${lines.length}, column ${lines[lines.length - 1].length + 1}.`);
  };
  const match = (pattern: RegExp): string => {
    pattern.lastIndex = at;
    const found = pattern.exec(text)?.[0] ?? fail();
    at += found.length;
    return found;
  };
  const skipSpace = () => void match(SPACE);
  const copyChar = () => { out += text[at++]; };
  const breakLine = (depth: number) => {
    if (pretty) out += `\n${"  ".repeat(depth)}`;
  };

  const value = (depth: number): void => {
    skipSpace();
    if (text[at] === "{") container("}", depth + 1);
    else if (text[at] === "[") container("]", depth + 1);
    else out += match(text[at] === '"' ? STRING : LITERAL);
  };
  const key = () => {
    skipSpace();
    out += match(STRING);
    skipSpace();
    if (text[at] !== ":") fail();
    copyChar();
    if (pretty) out += " ";
  };
  const container = (close: string, depth: number): void => {
    copyChar();
    skipSpace();
    if (text[at] === close) return copyChar();
    for (;;) {
      breakLine(depth);
      if (close === "}") key();
      value(depth);
      skipSpace();
      if (text[at] !== ",") break;
      copyChar();
    }
    if (text[at] !== close) fail();
    breakLine(depth - 1);
    copyChar();
  };

  value(0);
  skipSpace();
  if (at < text.length) fail();
  return text.endsWith("\n") ? `${out}\n` : out;
}
