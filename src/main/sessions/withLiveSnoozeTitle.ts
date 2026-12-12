import type { Session } from "../../shared/session";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { sessionTitleLine } from "../../shared/sessionTitleLine";

/**
 * The snooze with its watched session's current title, so a rename shows at once. Keeps the saved title once that
 * session is closed, and returns the same snooze when nothing changed.
 */
export function withLiveSnoozeTitle(
  snooze: SessionSnooze | undefined, sessions: ReadonlyMap<string, Session>,
): SessionSnooze | undefined {
  if (snooze?.kind !== "session") return snooze;
  const watched = sessions.get(snooze.sessionId);
  const title = watched && sessionTitleLine(watched.title);
  return !title || title === snooze.title ? snooze : { ...snooze, title };
}
