import type { SessionFilter } from "../../../shared/tabNav/SessionFilter";

/** What the rail says when the filter hides every session, or null when something still shows. */
export function railEmptyNotice(filter: SessionFilter, sectionsVisible: boolean): string | null {
  if (sectionsVisible) return null;
  if (filter.query.trim()) return "No matching tabs";
  if (filter.tags.length) return "No matching sessions";
  return filter.unreadOnly ? "No unread sessions" : null;
}
