import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PersistedState } from "../../shared/persistedState";
import { loadSessionMeta } from "../storage/sessionMeta";
import { sessionFromMeta } from "../storage/sessionFromMeta";
import { loadListsFromPersisted } from "../railLists/loadListsFromPersisted";
import { removeSessionFromLists } from "../railLists/removeSessionFromLists";
import type { SessionDeps } from "./SessionDeps";
import { cleanSnoozePrompts } from "./cleanSnoozePrompts";

/** Rebuild rail sessions, Home and the active tab from the saved state file. */
export async function restoreSavedState(
  { state, hydration }: SessionDeps,
  saved: PersistedState,
): Promise<void> {
  const { lists, openIds: savedIds } = loadListsFromPersisted(saved.pinned, saved.unpinned);
  const metas = await Promise.all(savedIds.map((id) => loadSessionMeta(id)));
  // No meta (missing, or an agent Birdsong no longer runs): hydration would drop it on open, so drop it now.
  const openIds = savedIds.filter((_, i) => metas[i]);
  state.railLists = savedIds.reduce(
    (next, id, i) => (metas[i] ? next : removeSessionFromLists(next, id)),
    lists,
  );
  state.homeId = saved.homeId && openIds.includes(saved.homeId) ? saved.homeId : null;
  savedIds.forEach((id, i) => {
    const meta = metas[i];
    if (!meta) return;
    const session = sessionFromMeta(id, meta);
    const until = saved.snoozedUntil?.[id];
    const watch = saved.snoozedPullRequests?.[id];
    const pr = githubPullRequest(watch?.url);
    if (id !== state.homeId && state.railLists.unpinnedIds.includes(id)) {
      let trigger: Parameters<typeof cleanSnoozePrompts>[1] | undefined;
      if (pr) {
        const condition = watch?.condition === "approval" ? "approval" : "checks";
        session.snoozedPullRequest = { url: pr.url, condition };
        trigger = condition;
      } else if (typeof until === "number" && Number.isFinite(new Date(until).getTime())) {
        session.snoozedUntil = until;
        trigger = "time";
      }
      try {
        if (trigger) session.snoozePrompts = cleanSnoozePrompts(saved.snoozePrompts?.[id], trigger);
      } catch {
        // A damaged entry only loses its prompts; the snooze still wakes the session.
      }
    }
    state.sessions.set(id, session);
  });
  // Anything else (none saved, a closed session, older builds' "switchboard") opens the top of the rail.
  state.setActiveTabId(openIds.includes(saved.activeTabId) ? saved.activeTabId : openIds[0] ?? null);
  if (state.activeTabId) await hydration.ensure(state.activeTabId);
}
