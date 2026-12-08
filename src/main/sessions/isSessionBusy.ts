import type { Session } from "../../shared/session";
import type { TranscriptTurn } from "../../shared/transcript";

/** Whether the session is mid-turn: connecting, running, or holding a just-accepted or queued prompt's turn. */
export function isSessionBusy(session: Session, turns: TranscriptTurn[] | undefined): boolean {
  if (session.status === "connecting" || session.status === "running") return true;
  // A just-accepted prompt opens its turn before the session reports running.
  return !!turns?.some((turn) => turn.status === "running");
}
