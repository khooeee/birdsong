import { nextActiveAfterClose } from "../railLists/nextActiveAfterClose";
import { removeSessionFromLists } from "../railLists/removeSessionFromLists";
import { saveSessionMeta } from "../storage/sessionMeta";
import { saveTranscript } from "../storage/sessionTranscripts";
import { clearUsageLimitResume } from "./clearUsageLimitResume";
import type { SessionDeps } from "./SessionDeps";

/** Close a session from the rail without deleting its folder. */
export async function softCloseSession(
  { state, agents }: Pick<SessionDeps, "state" | "agents">,
  sessionId: string,
): Promise<void> {
  const session = state.sessions.get(sessionId);
  if (!session) return;
  // A closed session must not prompt itself when it is reopened.
  clearUsageLimitResume(session);
  session.interrupted = undefined;
  session.workflowRun = undefined;
  await saveSessionMeta(session);
  if (state.hydrated.has(sessionId)) {
    await saveTranscript(sessionId, state.transcripts.get(sessionId) ?? []);
  }
  const acp = state.agents.get(sessionId);
  if (acp) {
    await acp.dispose();
    state.agents.delete(sessionId);
  }
  state.sessions.delete(sessionId);
  state.transcripts.delete(sessionId);
  state.hydrated.delete(sessionId);
  const showing = state.views().filter((view) => view.activeTabId === sessionId);
  const nextActive = showing.length ? nextActiveAfterClose(state.railLists, sessionId) : null;
  state.railLists = removeSessionFromLists(state.railLists, sessionId);
  for (const view of showing) state.setActiveTabId(nextActive, view);
  if (nextActive) agents.refreshCommandsIfNeeded(nextActive);
}
