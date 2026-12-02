import type { SessionState } from "./SessionState";

/** Sessions a quit would interrupt: the agent is mid-turn, or a turn is still open. */
export function interruptedSessionIds(state: SessionState): string[] {
  return [...state.sessions.values()]
    .filter((session) => session.status === "running" || transcriptRunning(state, session.id))
    .map((session) => session.id);
}

function transcriptRunning(state: SessionState, sessionId: string): boolean {
  return (state.transcripts.get(sessionId) ?? []).some((turn) => turn.status === "running");
}
