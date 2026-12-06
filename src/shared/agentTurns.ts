import { isNoticeTurn } from "./isNoticeTurn";
import { isShellTurn } from "./isShellTurn";
import { isVoiceTurn } from "./isVoiceTurn";
import type { TranscriptTurn } from "./transcript";

/** The turns the agent took part in, without the user's `!` commands, voice turns or Birdsong's notices. */
export function agentTurns(turns: TranscriptTurn[]): TranscriptTurn[] {
  return turns.filter((turn) => !isShellTurn(turn) && !isVoiceTurn(turn) && !isNoticeTurn(turn));
}
