import type { ActiveTabId } from "../activeTabId";
import type { Session } from "../session";
import { flatRailSessions } from "./flatRailSessions";
import type { SessionFilter } from "./SessionFilter";
import { sessionMatchesFilter } from "./sessionMatchesFilter";

/** Visible tab order for Ctrl+Tab: each session matching the filter. */
export function visibleTabOrder(
  pinned: Session[],
  unpinned: Session[],
  filter: SessionFilter,
  openId: ActiveTabId,
): string[] {
  return flatRailSessions(pinned, unpinned)
    .filter((session) => sessionMatchesFilter(session, filter, openId))
    .map((session) => session.id);
}
