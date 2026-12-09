import type { ActiveTabId } from "../activeTabId";
import type { Session } from "../session";
import type { SessionFilter } from "./SessionFilter";

/**
 * Whether a session appears under the current filter. Unread only also keeps running sessions, and the open
 * session: opening it marks it read, and it should not vanish until the user moves on.
 */
export function sessionMatchesFilter(session: Session, filter: SessionFilter, openId: ActiveTabId): boolean {
  const working = session.status === "running" || session.status === "connecting";
  if (filter.unreadOnly && !session.unread && !working && session.id !== openId) return false;
  const needle = filter.query.trim().toLowerCase();
  return !needle || session.title.toLowerCase().includes(needle);
}
