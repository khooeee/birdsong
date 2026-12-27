import type { SessionDeps } from "./SessionDeps";

/** Open or reopen a session and load its transcript before navigation. The renderer fetches the transcript it shows. */
export async function openSession(
  { state, persistence, hydration, agents }: SessionDeps,
  sessionId: string,
): Promise<boolean> {
  if (!state.sessions.has(sessionId)) {
    if (!(await hydration.reopen(sessionId))) {
      hydration.forgetMissing(sessionId);
      return false;
    }
  } else if (!(await hydration.ensure(sessionId))) {
    return false;
  }
  state.refreshPullRequests(sessionId);
  state.setActiveTabId(sessionId);
  state.emitSessions();
  void persistence.persist();
  agents.refreshCommandsIfNeeded(sessionId);
  return true;
}
