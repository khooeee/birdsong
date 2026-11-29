const OPEN_TAG = "<birdsong_context>";

/** The appended block, whole or cut off where the agent clipped its title. */
const BLOCK = /\s*<birdsong_context>[\s\S]*?(?:<\/birdsong_context>|…(?=\n|$)|$)/g;

/** A line-ending tag fragment, e.g. `<birdso…`, left when the clip landed inside the opening tag. */
const CUT_TAG = /\s*(<[a-z_]*)…?(?=\n|$)/g;

/**
 * Remove Birdsong's appended prompt context from an agent-generated title.
 * Some adapters (Vibe, Copilot, Codex's first preview) title a session from every prompt block,
 * so the `<birdsong_context>` block leaks into the title.
 */
export function stripBirdsongContext(title: string): string {
  return title
    .replace(BLOCK, "")
    .replace(CUT_TAG, (cut, tag: string) => (tag.length > 1 && OPEN_TAG.startsWith(tag) ? "" : cut))
    .trim();
}
