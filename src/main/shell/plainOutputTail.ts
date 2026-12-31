/** Keep this much of a command's output: the tail, where errors and summaries land. */
const MAX_CHARS = 64_000;

/** ANSI escapes: CSI (colors, cursor moves), OSC (titles, links) and two-byte sequences. */
const ANSI = /\x1b\[[0-?]*[ -/]*[@-~]|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-Z\\-_]/g;

/**
 * The end of a command's raw output as plain text: no color codes, progress redraws collapsed. `cut` says that
 * earlier output is already missing from `raw`.
 */
export function plainOutputTail(raw: string, cut: boolean): string {
  const lines = raw.replace(ANSI, "").replace(/\r\n/g, "\n").split("\n");
  // A bare carriage return redraws its line, as progress bars do: keep what was drawn last.
  const text = lines.map((line) => {
    const drawn = line.replace(/\r+$/, "");
    return drawn.slice(drawn.lastIndexOf("\r") + 1);
  }).join("\n").trimEnd();
  if (!cut && text.length <= MAX_CHARS) return text;
  const tail = text.slice(-MAX_CHARS);
  return `… earlier output dropped\n${tail.slice(tail.indexOf("\n") + 1)}`;
}
