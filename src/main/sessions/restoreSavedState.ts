import type { PersistedState } from "../../shared/persistedState";
import { loadSessionMeta } from "../storage/sessionMeta";
import { sessionFromMeta } from "../storage/sessionFromMeta";
import { loadListsFromPersisted } from "../railLists/loadListsFromPersisted";
import { removeSessionFromLists } from "../railLists/removeSessionFromLists";
import { unpinSessionInLists } from "../railLists/unpinSessionInLists";
import type { SessionDeps } from "./SessionDeps";
import { legacySavedSnooze } from "./legacySavedSnooze";

/** Rebuild rail sessions and the active tab from the saved state file, folding any legacy Home session into Pinned (or Snoozed). */
export async function restoreSavedState(
  { state, hydration }: SessionDeps,
  saved: PersistedState,
): Promise<void> {
  const pinned = saved.homeId ? [saved.homeId, ...saved.pinned] : saved.pinned;
  const { lists, openIds: savedIds } = loadListsFromPersisted(pinned, saved.unpinned);
  const metas = await Promise.all(savedIds.map((id) => loadSessionMeta(id)));
  // No meta (missing, or an agent Birdsong no longer runs): hydration would drop it on open, so drop it now.
  const openIds = savedIds.filter((_, i) => metas[i]);
  state.railLists = savedIds.reduce(
    (next, id, i) => (metas[i] ? next : removeSessionFromLists(next, id)),
    lists,
  );
  savedIds.forEach((id, i) => {
    const meta = metas[i];
    if (!meta) return;
    const session = sessionFromMeta(id, meta);
    // Keep a pending snooze on a migrated legacy Home session, moving it out of Pinned like any snoozed session.
    const snooze = state.railLists.unpinnedIds.includes(id)
      ? meta.snooze ?? legacySavedSnooze(saved, id)
      : id === saved.homeId ? meta.snooze : undefined;
    if (snooze) {
      session.snooze = snooze;
      if (state.railLists.pinnedIds.includes(id)) state.railLists = unpinSessionInLists(state.railLists, id);
    } else delete session.snooze;
    state.sessions.set(id, session);
    state.refreshPullRequests(id);
  });
  // Anything else (none saved or a closed session) opens the top of the rail.
  state.setActiveTabId(openIds.includes(saved.activeTabId) ? saved.activeTabId : openIds[0] ?? null);
  // Load the transcript while the window comes up; the renderer's first fetch joins this load.
  if (state.activeTabId) void hydration.ensure(state.activeTabId).catch(console.error);
}
