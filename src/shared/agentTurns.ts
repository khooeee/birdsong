import { isNoticeTurn } from "./isNoticeTurn";
import { isHandoffTurn } from "./isHandoffTurn";
import { isShellTurn } from "./isShellTurn";
import { isUnsentTurn } from "./isUnsentTurn";
import { isVoiceTurn } from "./isVoiceTurn";
import type { TranscriptTurn } from "./transcript";

/** The turns the agent took part in, excluding shell, voice, notices, handoff dividers and messages it never got. */
export function agentTurns(turns: TranscriptTurn[]): TranscriptTurn[] {
  return turns.filter((turn) =>
    !isShellTurn(turn) && !isVoiceTurn(turn) && !isNoticeTurn(turn) && !isHandoffTurn(turn) && !isUnsentTurn(turn));
}
