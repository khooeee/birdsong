import type { TranscriptTurn } from "./transcript";

/** A message that never reached the agent: its agent could not start, or the user stopped it first. */
export function isUnsentTurn(turn: TranscriptTurn): boolean {
  return turn.user?.unsent !== undefined;
}
