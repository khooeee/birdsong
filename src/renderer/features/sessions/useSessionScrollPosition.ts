import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { isFarFromBottom } from "./isFarFromBottom";
import { pinScrollToBottom } from "./pinScrollToBottom";
import { trackScrollPosition, type ScrollPosition } from "./trackScrollPosition";

/**
 * Keeps each session's place in the transcript, or its end in view. Returns stable functions: one jumps to the end,
 * the other gives the id of the message held in place in a session that was left scrolled up.
 * `onMove` must be stable; it hears where the open session is relative to its end.
 */
export function useSessionScrollPosition(
  sessionId: string | null,
  scrollRef: RefObject<HTMLElement | null>,
  onMove: (sessionId: string, following: boolean, far: boolean) => void,
): { jumpToEnd: () => void; heldMessageId: (sessionId: string) => string | undefined } {
  const positions = useRef(new Map<string, ScrollPosition>());
  const sessionIdRef = useRef(sessionId);
  sessionIdRef.current = sessionId;

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || !sessionId) return;
    const position = positions.current.get(sessionId) ?? { top: 0, pinned: true };
    positions.current.set(sessionId, position);
    return trackScrollPosition(element, position, () => onMove(sessionId, position.pinned, isFarFromBottom(element)));
  }, [sessionId, scrollRef, onMove]);

  const jumpToEnd = useCallback(() => {
    const id = sessionIdRef.current;
    const element = scrollRef.current;
    if (!element || !id) return;
    const position = positions.current.get(id) ?? { top: 0, pinned: true };
    positions.current.set(id, position);
    pinScrollToBottom(element, position);
  }, [scrollRef]);
  const heldMessageId = useCallback((id: string) => positions.current.get(id)?.anchor?.id, []);

  return { jumpToEnd, heldMessageId };
}
