import { startTransition, useEffect, useState } from "react";
import type { TranscriptTurn } from "../../../shared/transcript";
import { turnBatch } from "./turnBatch";
import { urgentTurns } from "./urgentTurns";

const NONE: ReadonlySet<string> = new Set();

/**
 * The turns to draw so far. Formatting every message of a long session takes most of a second, so draw the ones on
 * screen at once and add the rest in small batches, newest first. All of them end up drawn: Find searches the page.
 */
export function useDrawnTurns(turns: TranscriptTurn[], showTurnId: string | null | undefined): TranscriptTurn[] {
  const [drawn, setDrawn] = useState(NONE);

  // Set while rendering, so they are in this same update rather than the next one.
  const urgent = urgentTurns(turns, drawn, showTurnId);
  if (urgent.length) setDrawn(new Set([...drawn, ...urgent]));

  useEffect(() => {
    const batch = turnBatch(turns, drawn, turns.length - 1, -1);
    if (!batch.length) return;
    // A timer lets the last batch paint and clicks in; a transition lets them interrupt this one.
    const timer = setTimeout(() => startTransition(() => setDrawn((now) => new Set([...now, ...batch]))));
    return () => clearTimeout(timer);
  }, [turns, drawn]);

  return turns.every((turn) => drawn.has(turn.id)) ? turns : turns.filter((turn) => drawn.has(turn.id));
}
