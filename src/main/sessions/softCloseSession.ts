import { nextActiveAfterClose } from "../railLists/nextActiveAfterClose";
import { removeSessionFromLists } from "../railLists/removeSessionFromLists";
import { metaFromSession } from "../storage/metaFromSession";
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
  await saveSessionMeta(sessionId, metaFromSession(session));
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
  const wasActive = state.activeTabId === sessionId;
  const nextActive = wasActive ? nextActiveAfterClose(state.railLists, sessionId) : null;
  state.railLists = removeSessionFromLists(state.railLists, sessionId);
  if (wasActive) {
    state.setActiveTabId(nextActive);
    if (nextActive) agents.refreshCommandsIfNeeded(nextActive);
  }
}
