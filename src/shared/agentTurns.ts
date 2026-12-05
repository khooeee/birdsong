import { isReminderTurn } from "./isReminderTurn";
import { isShellTurn } from "./isShellTurn";
import { isVoiceTurn } from "./isVoiceTurn";
import type { TranscriptTurn } from "./transcript";

/** The turns the agent took part in, without reminder markers, the user's `!` commands or voice turns. */
export function agentTurns(turns: TranscriptTurn[]): TranscriptTurn[] {
  return turns.filter((turn) => !isReminderTurn(turn) && !isShellTurn(turn) && !isVoiceTurn(turn));
}
