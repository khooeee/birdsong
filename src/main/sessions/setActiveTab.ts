import type { SessionDeps } from "./SessionDeps";

/** Select a session right away, then load it. The renderer fetches the transcript of the session it shows. */
export async function setActiveTab(
  { state, persistence, hydration, agents }: SessionDeps,
  tabId: string,
): Promise<void> {
  if (!state.sessions.has(tabId)) return;
  const previous = state.activeTabId;
  state.setActiveTabId(tabId);
  state.emitSessions();
  const session = await hydration.ensure(tabId);
  if (!session) {
    // Its folder is gone, which left nothing selected: go back to the session that was.
    if (state.activeTabId === null && previous && state.sessions.has(previous)) {
      state.setActiveTabId(previous);
      state.emitSessions();
    }
    return;
  }
  // GitHub servers signed in to since the last visit can add links.
  if (state.refreshPullRequests(tabId)) state.emitSessions();
  void persistence.persistSelection(session).catch(console.error);
  agents.refreshCommandsIfNeeded(tabId);
}
