import type { SessionRailLists } from "./SessionRailLists";
import { removeSessionFromLists } from "./removeSessionFromLists";

/** Move a pinned session to the top of Recent. */
export function unpinSessionInLists(lists: SessionRailLists, sessionId: string): SessionRailLists {
  if (!lists.pinnedIds.includes(sessionId)) return lists;
  const { pinnedIds, unpinnedIds } = removeSessionFromLists(lists, sessionId);
  return { pinnedIds, unpinnedIds: [sessionId, ...unpinnedIds] };
}
