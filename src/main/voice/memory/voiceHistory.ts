import type { TranscriptTurn } from "../../../shared/transcript";

function excerpt(text: string, limit: number, match: number): string {
  if (text.length <= limit) return text;
  // Keep the conclusion (often a correction) when no particular phrase was requested.
  if (match < 0) return text.slice(0, limit / 2) + "…" + text.slice(-limit / 2);
  const start = Math.max(0, Math.min(text.length - limit, match - Math.floor(limit / 3)));
  const end = start + limit;
  return (start ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
}

/** A bounded window on this session's spoken exchanges. Exclude agent turns and unsolicited announcements. */
export function voiceHistory(turns: TranscriptTurn[], lookup?: { query: string; before?: number }) {
  const query = lookup?.query.toLowerCase() ?? "";
  const limit = lookup ? 600 : 300;
  const matches = [];
  for (let i = turns.length - 1; i >= 0; i--) {
    const { user, assistant, at } = turns[i];
    if (user?.role !== "voice" || at >= (lookup?.before ?? Infinity)) continue;
    const reply = assistant?.role === "voice" ? assistant.text : "";
    const questionMatch = query ? user.text.toLowerCase().indexOf(query) : -1;
    const replyMatch = query ? reply.toLowerCase().indexOf(query) : -1;
    if (query && questionMatch < 0 && replyMatch < 0) continue;
    matches.push({
      at,
      date: new Date(at).toLocaleDateString(undefined, { dateStyle: "medium" }),
      user: excerpt(user.text, limit, questionMatch),
      reply: excerpt(reply, limit, replyMatch),
    });
    if (matches.length === (lookup ? 5 : 8)) break;
  }
  return matches.reverse();
}
