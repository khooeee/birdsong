import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";

const LABELS = { waiting: "Not sent", sent: "Sent with the next message" };

/** `turn` with its message marked as a todo that waits for the next message, or that went along with it. */
export function todoTurn(turn: TranscriptTurn, todo: NonNullable<TranscriptItem["todo"]>): TranscriptTurn {
  return turn.user ? { ...turn, user: { ...turn.user, todo, unsent: LABELS[todo] } } : turn;
}
