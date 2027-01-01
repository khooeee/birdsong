import type { SessionRailLists } from "./SessionRailLists";

/** The saved lists without blanks or repeats. A session saved in both stays pinned. */
export function loadListsFromPersisted(
  pinned: string[],
  unpinned: string[],
): { lists: SessionRailLists; openIds: string[] } {
  const pinnedIds = new Set(pinned.filter(Boolean));
  const openIds = [...new Set([...pinnedIds, ...unpinned.filter(Boolean)])];
  return {
    lists: { pinnedIds: [...pinnedIds], unpinnedIds: openIds.filter((id) => !pinnedIds.has(id)) },
    openIds,
  };
}
