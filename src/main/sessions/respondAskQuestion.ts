import type { SessionState } from "./SessionState";

/** Sends the user's answer to the agent that asked; a stale or already answered request is ignored. */
export function respondAskQuestion(state: SessionState, requestId: string, outcome: unknown): void {
  const sessionId = state.askOwners.get(requestId);
  if (!sessionId) return;
  state.askOwners.delete(requestId);
  state.agents.get(sessionId)?.respondAskQuestion(requestId, outcome);
}
