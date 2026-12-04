import type { TranscriptItem, TranscriptTurn } from "./transcript";

/** A `!` command the user ran from the composer; its agent was not prompted. */
export function isShellTurn(turn: TranscriptTurn): turn is TranscriptTurn & { user: TranscriptItem & { role: "shell" } } {
  return turn.user?.role === "shell";
}
