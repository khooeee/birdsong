import { neighborInOrder } from "../../shared/tabNav/neighborInOrder";
import type { SessionRailLists } from "./SessionRailLists";

/** Rail order: next after `sessionId`, else previous, else null (no session left). */
export function nextActiveAfterClose(lists: SessionRailLists, sessionId: string): string | null {
  return neighborInOrder([...lists.pinnedIds, ...lists.unpinnedIds], sessionId);
}
