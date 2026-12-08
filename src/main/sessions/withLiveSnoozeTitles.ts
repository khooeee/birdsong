import type { Session } from "../../shared/session";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { sessionTitleLine } from "../../shared/sessionTitleLine";

/**
 * The snoozes with each watched session's current title, so a rename shows at once. Keeps the saved title once that
 * session is closed, and returns the same array when nothing changed.
 */
export function withLiveSnoozeTitles(
  snoozes: SessionSnooze[] | undefined, sessions: ReadonlyMap<string, Session>,
): SessionSnooze[] | undefined {
  if (!snoozes?.some(({ afterSession }) => afterSession)) return snoozes;
  let changed = false;
  const live = snoozes.map((snooze) => {
    const watched = snooze.afterSession && sessions.get(snooze.afterSession.sessionId);
    const title = watched && sessionTitleLine(watched.title);
    if (!title || title === snooze.afterSession?.title) return snooze;
    changed = true;
    return { ...snooze, afterSession: { ...snooze.afterSession!, title } };
  });
  return changed ? live : snoozes;
}
