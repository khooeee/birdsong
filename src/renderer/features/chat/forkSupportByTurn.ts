import { isHandoffTurn } from "../../../shared/isHandoffTurn";
import type { TranscriptTurn } from "../../../shared/transcript";

/** Historical turns use the capability of the agent that handled them. */
export function forkSupportByTurn(turns: readonly TranscriptTurn[]): ReadonlyMap<string, boolean> {
  const support = new Map<string, boolean>();
  let historical: boolean | undefined;
  for (let index = turns.length - 1; index >= 0; index -= 1) {
    const turn = turns[index]!;
    if (isHandoffTurn(turn)) {
      support.set(turn.id, false);
      historical = turn.user.handoffFrom?.supportsForkAtMessage ?? false;
    } else if (historical !== undefined) {
      support.set(turn.id, historical);
    }
  }
  return support;
}
