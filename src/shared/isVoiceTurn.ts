import type { TranscriptTurn } from "./transcript";

/** What the user and voice said to each other on this session; never sent to the agent. A reply-only turn has no `user`. */
export function isVoiceTurn(turn: TranscriptTurn): boolean {
  return turn.user?.role === "voice" || turn.assistant?.role === "voice";
}
