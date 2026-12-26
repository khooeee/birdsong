import type { TranscriptItem } from "./transcript";

/** An item's text around the label its `link` covers; undefined when it has no link or the text lacks the label. */
export function splitAtLink({ text, link }: Pick<TranscriptItem, "text" | "link">) {
  const start = link ? text.indexOf(link.label) : -1;
  if (!link || start < 0) return undefined;
  return { before: text.slice(0, start), link, after: text.slice(start + link.label.length) };
}
