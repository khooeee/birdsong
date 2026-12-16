import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import { isFarFromBottom } from "./isFarFromBottom";
import { pinScrollToBottom } from "./pinScrollToBottom";
import { trackScrollPosition } from "./trackScrollPosition";

/**
 * Keeps each session's place in the transcript, or its end in view. Returns a stable function that jumps to the end.
 * `onMove` must be stable; it hears where the open session is relative to its end.
 */
export function useSessionScrollPosition(
  sessionId: string | null,
  scrollRef: RefObject<HTMLElement | null>,
  onMove: (sessionId: string, following: boolean, far: boolean) => void,
): () => void {
  const positions = useRef(new Map<string, { top: number; pinned: boolean }>());
  const sessionIdRef = useRef(sessionId);
  sessionIdRef.current = sessionId;

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || !sessionId) return;
    const position = positions.current.get(sessionId) ?? { top: 0, pinned: true };
    positions.current.set(sessionId, position);
    return trackScrollPosition(element, position, () => onMove(sessionId, position.pinned, isFarFromBottom(element)));
  }, [sessionId, scrollRef, onMove]);

  return useCallback(() => {
    const id = sessionIdRef.current;
    const element = scrollRef.current;
    if (!element || !id) return;
    const position = positions.current.get(id) ?? { top: 0, pinned: true };
    positions.current.set(id, position);
    pinScrollToBottom(element, position);
  }, [scrollRef]);
}
