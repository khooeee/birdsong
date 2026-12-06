import { isHandoffTurn } from "../../shared/isHandoffTurn";
import type { TranscriptTurn } from "../../shared/transcript";

/** The turns the current agent session saw: everything after the last Continue with. */
export function turnsSinceHandoff(turns: TranscriptTurn[]): TranscriptTurn[] {
  const last = turns.findLastIndex(isHandoffTurn);
  return last < 0 ? turns : turns.slice(last + 1);
}
