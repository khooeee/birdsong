/** Characters shown on each side of a match. A side with less text gives its spare room to the other. */
const CONTEXT = 150;
/** How far a cut moves to reach the edge of a word. Text without spaces, such as a long URL, is cut mid-word. */
const MAX_WORD = 30;

/** The first match in `text`, which must contain `needleLower` ignoring case, with the text around it on one line. */
export function matchSnippet(text: string, needleLower: string): string {
  const matchStart = text.toLowerCase().indexOf(needleLower);
  const matchEnd = matchStart + needleLower.length;
  const spareBefore = Math.max(0, CONTEXT - matchStart);
  const spareAfter = Math.max(0, CONTEXT - (text.length - matchEnd));
  const start = wordStart(text, matchStart - CONTEXT - spareAfter, matchStart);
  const end = wordEnd(text, matchEnd + CONTEXT + spareBefore, matchEnd);
  const snippet = text.slice(start, end).replace(/\s+/g, " ").trim();
  return `${start > 0 ? "…" : ""}${snippet}${end < text.length ? "…" : ""}`;
}

/** Move a cut at `start` forward to the start of a word, but not past `limit`. */
function wordStart(text: string, start: number, limit: number): number {
  if (start <= 0) return 0;
  const space = text.slice(start - 1, Math.min(start + MAX_WORD, limit)).search(/\s/);
  return space < 0 ? start : start + space;
}

/** Move a cut at `end` back to the end of a word, but not before `limit`. */
function wordEnd(text: string, end: number, limit: number): number {
  if (end >= text.length) return text.length;
  const from = Math.max(end - MAX_WORD, limit);
  const space = text.slice(from, end + 1).search(/\s\S*$/);
  return space < 0 ? end : from + space;
}
