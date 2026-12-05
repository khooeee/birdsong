import { isReminderTurn } from "./isReminderTurn";
import { isShellTurn } from "./isShellTurn";
import type { TranscriptTurn } from "./transcript";

/** A local shell command or reminder does not supersede the agent's last plan. */
export function latestAgentTurn(turns: readonly TranscriptTurn[]): TranscriptTurn | undefined {
  return turns.findLast((turn) => !isShellTurn(turn) && !isReminderTurn(turn));
}
