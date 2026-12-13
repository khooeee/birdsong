const DIRECTION = /^\[speak [^\]\r\n]+\]\s*/i;

/** Past this, the reply is summarized by truncation and the chat has the rest. */
const MAX_SPOKEN = 1200;

/** Drop a fenced code block entirely; the chat keeps it. */
function stripCode(text: string): string {
  return text.replace(/```[\s\S]*?```/g, " ").replace(/`([^`]*)`/g, "$1");
}

/** Markdown to plain sentences a voice can read: no syntax, links keep their text, lists become sentences. */
function plain(text: string): string {
  return stripCode(text)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/https?:\/\/\S+/g, "the link in the chat")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * An agent reply as direct voice should speak it: TTS directions removed, markdown flattened,
 * capped so a wall of text doesn't hold the call.
 */
export function speakableText(reply: string): string {
  const text = plain(reply.trim().replace(DIRECTION, ""));
  if (text.length <= MAX_SPOKEN) return text;
  const cut = text.slice(0, MAX_SPOKEN);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "), cut.lastIndexOf("\n"));
  const body = end > MAX_SPOKEN / 2 ? cut.slice(0, end + 1) : cut;
  return `${body.trim()} … The full reply is in the chat.`;
}
