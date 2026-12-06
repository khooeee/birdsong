import type { TranscriptItem, TranscriptTurn } from "./transcript";

/** Where Continue with moved the session to another agent; never sent to an agent as a turn. */
export function isHandoffTurn(turn: TranscriptTurn): turn is TranscriptTurn & { user: TranscriptItem & { role: "handoff" } } {
  return turn.user?.role === "handoff";
}
