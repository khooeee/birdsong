import type { TranscriptTurn } from "../../../shared/transcript";
import { steerEvents } from "./steerEvents";

/** Characters of messages to draw in one go: a few screens of text, formatted in some 20 ms. */
const BATCH_CHARS = 20_000;
/** What a turn costs on top of its text, in the same unit, so many short turns also split into batches. */
const TURN_CHARS = 1_000;

function turnCost(turn: TranscriptTurn): number {
  const messages = [turn.user, turn.assistant, ...steerEvents(turn.events)];
  return messages.reduce((cost, message) => cost + (message?.text.length ?? 0), TURN_CHARS);
}

/** Ids of the undrawn turns to draw next, walking from index `from` by `step`. A long turn can exceed the budget. */
export function turnBatch(
  turns: readonly TranscriptTurn[],
  drawn: ReadonlySet<string>,
  from: number,
  step: 1 | -1,
  budget = BATCH_CHARS,
): string[] {
  const ids: string[] = [];
  let cost = 0;
  for (let index = from; index >= 0 && index < turns.length && cost < budget; index += step) {
    const turn = turns[index]!;
    if (drawn.has(turn.id)) continue;
    ids.push(turn.id);
    cost += turnCost(turn);
  }
  return ids;
}
