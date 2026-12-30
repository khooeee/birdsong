import type { SessionState } from "./SessionState";

/** End an agent that never opened its session, such as one that hangs or refuses, so the next message starts a fresh one. */
export async function dropUnopenedAgent(state: SessionState, sessionId: string): Promise<void> {
  const acp = state.agents.get(sessionId);
  if (!acp || acp.sessionId) return;
  state.agents.delete(sessionId);
  await acp.dispose().catch(() => undefined);
}
