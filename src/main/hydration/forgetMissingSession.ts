import { removeSessionFromLists } from "../railLists/removeSessionFromLists";
import type { SessionState } from "../sessions/SessionState";
import type { SessionPersistence } from "../sessions/SessionPersistence";

/** Session folder missing: drop the open entry and tell the UI. */
export function forgetMissingSession(
  state: SessionState,
  persistence: SessionPersistence,
  sessionId: string,
): void {
  const title = state.sessions.get(sessionId)?.title;
  if (state.sessions.has(sessionId)) {
    state.sessions.delete(sessionId);
    state.transcripts.delete(sessionId);
    state.hydrated.delete(sessionId);
    state.railLists = removeSessionFromLists(state.railLists, sessionId);
    for (const view of state.views()) if (view.activeTabId === sessionId) state.setActiveTabId(null, view);
    state.emitSessions();
  }
  state.send("session:removed", {
    message: `${title ? `Session “${title}”` : "That session"} is no longer on disk and was removed.`,
  });
  void persistence.persist();
}
