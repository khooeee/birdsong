import { isReminderTurn } from "./isReminderTurn";
import { isShellTurn } from "./isShellTurn";
import type { TranscriptTurn } from "./transcript";

/** The turns the agent took part in, without reminder markers or the user's `!` commands. */
export function agentTurns(turns: TranscriptTurn[]): TranscriptTurn[] {
  return turns.filter((turn) => !isReminderTurn(turn) && !isShellTurn(turn));
}
