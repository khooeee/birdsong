import type { SessionRailLists } from "./SessionRailLists";
import { removeSessionFromLists } from "./removeSessionFromLists";

/** Insert at the top of pinned. */
export function prependPinnedInLists(lists: SessionRailLists, sessionId: string): SessionRailLists {
  const { pinnedIds, unpinnedIds } = removeSessionFromLists(lists, sessionId);
  return { pinnedIds: [sessionId, ...pinnedIds], unpinnedIds };
}
