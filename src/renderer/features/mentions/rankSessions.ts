import type { Session } from "../../../shared/session";
import { fuzzyMatch } from "../goToFile/fuzzyMatch";
import type { MentionOption } from "./MentionOption";

const LIMIT = 3;

/**
 * Sessions whose title matches `needle` (lowercase) tightly, best first. fuzzyMatch gives 16 a character
 * and 8 more for a word start or a run, so 20 a character keeps titles typed by word starts or runs
 * ("fixlog" for "Fix login bug") and drops letters scattered over a long title.
 */
export function rankSessions(sessions: readonly Session[], needle: string): MentionOption[] {
  const hits: Array<Extract<MentionOption, { kind: "session" }> & { score: number }> = [];
  for (const session of sessions) {
    const match = fuzzyMatch(session.title, session.title.toLowerCase(), needle);
    if (!match || match.score < needle.length * 20) continue;
    hits.push({ kind: "session", session, positions: match.positions, score: match.score });
  }
  hits.sort((a, b) => b.score - a.score || a.session.title.length - b.session.title.length);
  return hits.slice(0, LIMIT);
}
