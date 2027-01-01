import { isSessionSnoozed } from "../../shared/isSessionSnoozed";
import type { SessionState } from "../sessions/SessionState";

/** Sessions in the list that the history limits never remove, however old: the user or an agent is not done with them. */
export function historyKeepIds(state: SessionState): Set<string> {
  // Hydrated sessions were opened since launch, which covers every running one.
  const keep = new Set([...state.railLists.pinnedIds, ...state.hydrated]);
  if (state.homeId) keep.add(state.homeId);
  for (const { activeTabId } of state.views()) if (activeTabId) keep.add(activeTabId);
  for (const session of state.sessions.values()) {
    const { id, unread, interrupted, resumeAt, workflowRun } = session;
    if (session.sandbox || unread || interrupted || resumeAt || workflowRun || isSessionSnoozed(session)) keep.add(id);
    if (workflowRun) keep.add(workflowRun.sessionId);
  }
  return keep;
}
