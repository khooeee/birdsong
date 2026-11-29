const OPEN_TAG = "<birdsong_context>";

/** A whole appended block. Removed first so an ellipsis inside it cannot end the match early. */
const COMPLETE = /<birdsong_context>[\s\S]*?<\/birdsong_context>/g;

/** An unclosed block, cut off where the agent clipped its title with "…" (or at the end). */
const CLIPPED = /<birdsong_context>[\s\S]*?(?:…(?=\n|$)|$)/g;

/** A line-ending tag fragment, e.g. `<birdso…`, left when the clip landed inside the opening tag. */
const CUT_TAG = /<[a-z_]*(…?)(?=\n|$)/g;

/** The adapter's "…" marks a real clip; without it, demand more of the tag so `a<b` stays. */
function isCutTag([fragment, ellipsis]: RegExpExecArray): boolean {
  const tag = ellipsis ? fragment.slice(0, -1) : fragment;
  return tag.length >= (ellipsis ? 2 : 6) && OPEN_TAG.startsWith(tag);
}

/** Drop each match and the whitespace before it, in linear time per match. */
function cut(text: string, pattern: RegExp, accept: (match: RegExpExecArray) => boolean = () => true): string {
  let out = "";
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (!accept(match)) continue;
    out = (out + text.slice(last, match.index)).trimEnd();
    last = match.index + match[0].length;
  }
  return out + text.slice(last);
}

/**
 * Remove Birdsong's appended prompt context from an agent-generated title.
 * Some adapters (Vibe, Copilot, Codex's first preview) title a session from every prompt block,
 * so the `<birdsong_context>` block leaks into the title.
 */
export function stripBirdsongContext(title: string): string {
  return cut(cut(cut(title, COMPLETE), CLIPPED), CUT_TAG, isCutTag).trim();
}
