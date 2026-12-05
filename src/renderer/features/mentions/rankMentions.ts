import type { Session } from "../../../shared/session";
import type { PathEntry } from "../goToFile/PathEntry";
import { rankEntries } from "../goToFile/rankEntries";
import type { MentionOption } from "./MentionOption";
import { rankSessions } from "./rankSessions";

const NO_POSITIONS: readonly number[] = [];
const RECENT_SESSIONS = 3;

/**
 * The `@` menu for `query`: a few matching sessions first, then files and folders ranked as in Go to File.
 * With nothing typed yet it offers the open editor tabs and the first sessions in the rail.
 */
export function rankMentions(
  entries: readonly PathEntry[],
  tabs: readonly PathEntry[],
  sessions: readonly Session[],
  query: string,
): MentionOption[] {
  const needle = query.toLowerCase();
  if (!needle) {
    return [
      ...tabs.map((entry): MentionOption => ({ kind: "path", entry, positions: NO_POSITIONS })),
      ...sessions.slice(0, RECENT_SESSIONS).map((session): MentionOption => ({ kind: "session", session, positions: NO_POSITIONS })),
    ];
  }
  const paths = rankEntries(entries, query).map((hit): MentionOption => ({ kind: "path", ...hit }));
  return [...rankSessions(sessions, needle), ...paths];
}
