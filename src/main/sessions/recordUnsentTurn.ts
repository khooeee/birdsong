import { randomUUID } from "node:crypto";
import type { TranscriptItem } from "../../shared/transcript";
import { recordTurn } from "./recordTurn";
import type { SessionState } from "./SessionState";

/**
 * Keep a message the agent never got in the transcript, with `unsent` saying why; returns its turn id. A `waiting` one
 * may still be sent: `unsent` is what it says if Birdsong quits first.
 */
export function recordUnsentTurn(
  state: SessionState, sessionId: string, message: Pick<TranscriptItem, "id" | "text" | "at">, unsent: string,
  waiting = false,
): string {
  const id = randomUUID();
  recordTurn(state, sessionId, {
    id, at: message.at, user: { ...message, role: "user", unsent, queued: waiting || undefined }, assistant: null,
    events: [], fileChanges: [], status: waiting ? "running" : "stopped",
  });
  return id;
}
