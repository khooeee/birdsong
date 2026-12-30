import type { SessionState } from "./SessionState";
import { setSessionStatus } from "./setSessionStatus";

/**
 * Stop, for a message still waiting for its agent to start. The agent ends too, so one that hangs starts fresh with
 * the next message. False when no message is waiting.
 */
export function stopSending(state: SessionState, sessionId: string): boolean {
  if (!state.sends.stop(sessionId)) return false;
  const acp = state.agents.get(sessionId);
  state.agents.delete(sessionId);
  void acp?.dispose().catch(() => undefined);
  // Like a session restored at launch: no agent until the next prompt or visit.
  setSessionStatus(state, sessionId, "idle", null);
  return true;
}
