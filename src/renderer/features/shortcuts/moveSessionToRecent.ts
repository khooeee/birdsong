import { isSessionSnoozed } from "../../../shared/isSessionSnoozed";
import { flatRailSessions } from "../../../shared/tabNav/flatRailSessions";
import { neighborInOrder } from "../../../shared/tabNav/neighborInOrder";
import type { Workspace } from "./Workspace";

/**
 * Unpin or unsnooze the open session, select its neighbor and let its agent stop once it has no work left.
 * Home and sessions already in Recent stay put.
 */
export function moveSessionToRecent({ pinned, unpinned, activeSession, activeTabId: id, selectTab }: Workspace): void {
  if (!id || activeSession?.home) return;
  const isPinned = pinned.some((session) => session.id === id);
  const isSnoozed = unpinned.some((session) => session.id === id && isSessionSnoozed(session));
  if (!isPinned && !isSnoozed) return;
  const next = neighborInOrder(flatRailSessions(pinned, unpinned).map((session) => session.id), id);
  if (next) selectTab(next);
  void (isPinned
    ? window.birdsong.unpinSession(id, { stopAgent: true })
    : window.birdsong.cancelSnoozeToRecent(id));
}
