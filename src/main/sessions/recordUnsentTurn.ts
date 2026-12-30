import { randomUUID } from "node:crypto";
import type { TranscriptItem } from "../../shared/transcript";
import { recordTurn } from "./recordTurn";
import type { SessionState } from "./SessionState";

/** Keep a message the agent never got in the transcript, with `unsent` saying why; returns its turn id. */
export function recordUnsentTurn(
  state: SessionState, sessionId: string, message: Pick<TranscriptItem, "id" | "text" | "at">, unsent: string,
): string {
  const id = randomUUID();
  recordTurn(state, sessionId, {
    id, at: message.at, user: { ...message, role: "user", unsent }, assistant: null, events: [], fileChanges: [],
    status: "stopped",
  });
  return id;
}
