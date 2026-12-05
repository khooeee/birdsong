import { mentionToken } from "../../../shared/mentionToken";
import type { MentionQuery } from "./mentionQuery";

/** `text` with the mention being typed replaced by `@name` and a space, and where the caret goes after it. */
export function insertMention(text: string, at: MentionQuery, name: string): { value: string; cursor: number } {
  const after = text.slice(at.end);
  const token = `${mentionToken(name)}${/^\s/.test(after) ? "" : " "}`;
  const cursor = at.start + token.length + (/^\s/.test(after) ? 1 : 0);
  return { value: text.slice(0, at.start) + token + after, cursor };
}
