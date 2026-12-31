import type { ActiveTabId } from "../activeTabId";
import { hasTag } from "../hasTag";
import { runningBackgroundTasks } from "../runningBackgroundTasks";
import type { Session } from "../session";
import type { SessionFilter } from "./SessionFilter";

/**
 * Whether a session appears under the current filter. Unread only also keeps running sessions and
 * those with a background task running. Unread only and tags
 * both keep the open session: opening marks it read, and a new one has no tags yet, so it should not vanish until
 * the user moves on.
 */
export function sessionMatchesFilter(session: Session, filter: SessionFilter, openId: ActiveTabId): boolean {
  if (session.id !== openId) {
    const working = session.status === "running" || session.status === "connecting" ||
      runningBackgroundTasks(session).length > 0;
    if (filter.unreadOnly && !session.unread && !working) return false;
    if (!filter.tags.every((tag) => hasTag(session.tags, tag))) return false;
  }
  const needle = filter.query.trim().toLowerCase();
  return !needle || session.title.toLowerCase().includes(needle);
}
