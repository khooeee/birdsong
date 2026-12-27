import type { TranscriptTurn } from "../../../shared/transcript";
import { turnBatch } from "./turnBatch";

/** Characters to draw at the end, or on each side of the turn to show: about two screens. */
const OPENING_CHARS = 8_000;

/**
 * Ids of the undrawn turns the reader would miss right now: the turn to show with its neighbors, turns newer than any
 * drawn one, and on opening, the end of the transcript.
 */
export function urgentTurns(
  turns: readonly TranscriptTurn[],
  drawn: ReadonlySet<string>,
  showTurnId: string | null | undefined,
): string[] {
  const newestDrawn = turns.findLastIndex((turn) => drawn.has(turn.id));
  const shown = showTurnId ? turns.findIndex((turn) => turn.id === showTurnId) : -1;
  const around = shown >= 0 && !drawn.has(showTurnId!)
    ? [...turnBatch(turns, drawn, shown, 1, OPENING_CHARS), ...turnBatch(turns, drawn, shown - 1, -1, OPENING_CHARS)]
    : [];
  if (newestDrawn >= 0) return [...around, ...turns.slice(newestDrawn + 1).map((turn) => turn.id)];
  // Opened away from the end: the last turn is enough there, and marks the turns before it as older.
  return around.length ? [...around, turns.at(-1)!.id] : turnBatch(turns, drawn, turns.length - 1, -1, OPENING_CHARS);
}
