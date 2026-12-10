import type { SessionFilter } from "../../../shared/tabNav/SessionFilter";

/** What the rail says when the filter hides every session, or null when something still shows. */
export function railEmptyNotice(filter: SessionFilter, homeVisible: boolean, sectionsVisible: boolean): string | null {
  if (sectionsVisible) return null;
  if (filter.query.trim()) return homeVisible ? null : "No matching tabs";
  if (filter.tags.length) return homeVisible ? null : "No matching sessions";
  // Home may stay as the open session; still say nothing else is unread.
  return filter.unreadOnly ? "No unread sessions" : null;
}
