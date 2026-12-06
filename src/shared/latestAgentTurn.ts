import { isNoticeTurn } from "./isNoticeTurn";
import { isShellTurn } from "./isShellTurn";
import { isVoiceTurn } from "./isVoiceTurn";
import type { TranscriptTurn } from "./transcript";

/** A local shell command, voice turn or Birdsong notice does not supersede the agent's last plan. */
export function latestAgentTurn(turns: readonly TranscriptTurn[]): TranscriptTurn | undefined {
  return turns.findLast((turn) => !isShellTurn(turn) && !isVoiceTurn(turn) && !isNoticeTurn(turn));
}
