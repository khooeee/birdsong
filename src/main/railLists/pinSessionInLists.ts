import type { SessionRailLists } from "./SessionRailLists";
import { prependPinnedInLists } from "./prependPinnedInLists";

export function pinSessionInLists(lists: SessionRailLists, sessionId: string): SessionRailLists {
  if (lists.pinnedIds.includes(sessionId)) return lists;
  return prependPinnedInLists(lists, sessionId);
}
