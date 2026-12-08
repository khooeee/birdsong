import type { TranscriptTurn } from "../../shared/transcript";

/** Streaming chunks are most session events and cannot end a turn; anything else is worth a re-check. */
export function mayEndTurn(channel: string, payload: unknown): boolean {
  if (channel === "subagent:turn") return false;
  if (channel === "transcript") return (payload as { turn: TranscriptTurn }).turn.status !== "running";
  return true;
}
