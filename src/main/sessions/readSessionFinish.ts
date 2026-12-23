import { agentTurns } from "../../shared/agentTurns";
import { isSessionBusy } from "./isSessionBusy";
import type { SessionFinish } from "./SessionFinish";
import type { SessionState } from "./SessionState";

/**
 * How the session's work ended, or undefined while it still has work: a turn running or queued, an agent switch, a
 * usage-limit resume, Auto continue, or a turn that quitting interrupted.
 */
export function readSessionFinish(state: SessionState, sessionId: string): SessionFinish | undefined {
  const session = state.sessions.get(sessionId);
  if (!session) return "closed";
  const turns = state.transcripts.get(sessionId);
  if (isSessionBusy(session, turns) || state.switchingAgents.has(sessionId)) return undefined;
  if (session.resumeAt !== undefined || session.autoContinue || session.interrupted) return undefined;
  if (session.status === "error") return "failed";
  return agentTurns(turns ?? []).at(-1)?.status === "stopped" ? "stopped" : "finished";
}
