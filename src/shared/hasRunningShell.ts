import { isShellTurn } from "./isShellTurn";
import type { TranscriptTurn } from "./transcript";

/** A `!` command from the composer is still running; Stop ends it before the agent's turn. */
export function hasRunningShell(turns: readonly TranscriptTurn[]): boolean {
  return turns.some((turn) => isShellTurn(turn) && turn.status === "running");
}
