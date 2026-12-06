import type { TranscriptTurn } from "./transcript";

/** A note Birdsong added to the session itself, such as a snooze ending; the agent never sees it. */
export function isNoticeTurn(turn: TranscriptTurn): boolean {
  return turn.assistant?.role === "notice";
}
