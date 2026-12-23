import { type RefObject, useEffect, useRef } from "react";
import type { TranscriptTurn } from "../../../shared/transcript";
import { flashEventElement } from "./flashEventElement";

/** Scroll to and flash a main transcript event once per focus key. */
export function useFocusTranscriptEvent(
  focusTurnId: string | null,
  focusEventId: string | null,
  focusEventKey: number,
  scrollRef: RefObject<HTMLElement | null>,
  turns: TranscriptTurn[],
): void {
  const flashedKey = useRef<number | null>(null);

  useEffect(() => {
    if (!focusTurnId || !focusEventId || flashedKey.current === focusEventKey) return;
    const scroller = scrollRef.current;
    const el = scroller?.querySelector<HTMLElement>(
      `[data-turn-id="${CSS.escape(focusTurnId)}"] [data-event-id="${CSS.escape(focusEventId)}"]`,
    );
    // Transcript may not be painted yet; retry when turns arrive.
    if (!scroller || !el) return;

    // Mark on the next frame: StrictMode cancels this run and mounts again, which must still flash.
    let marked = false;
    const mark = requestAnimationFrame(() => {
      marked = true;
      flashedKey.current = focusEventKey;
    });
    const stop = flashEventElement(scroller, el);
    // Once marked, later turn updates leave the running flash alone.
    return () => {
      cancelAnimationFrame(mark);
      if (!marked) stop();
    };
  }, [focusTurnId, focusEventId, focusEventKey, scrollRef, turns]);
}
