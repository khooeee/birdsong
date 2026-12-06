import { isHandoffTurn } from "../../shared/isHandoffTurn";
import type { TranscriptTurn } from "../../shared/transcript";
import type { ManagedSession } from "../sessions/ManagedSession";

/** Reserve the brief for one request. A refused prompt leaves it pending for the next request. */
export function takeHandoffBrief(session: ManagedSession, turns: TranscriptTurn[], inFlight: Set<string>) {
  if (!session.handoffPending) return null;
  const handoff = turns.findLast(isHandoffTurn);
  if (!handoff?.assistant?.text) return null;
  const key = `${session.id}/${handoff.id}`;
  if (inFlight.has(key)) return null;
  inFlight.add(key);
  return {
    text: handoff.assistant.text,
    settle: (delivered: boolean, currentTurns: TranscriptTurn[]): boolean => {
      inFlight.delete(key);
      if (!delivered || currentTurns.findLast(isHandoffTurn)?.id !== handoff.id) return false;
      session.handoffPending = undefined;
      return true;
    },
  };
}
