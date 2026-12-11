import { useEffect, useRef, type FocusEvent, type KeyboardEvent, type RefObject } from "react";
import type { MessageBookmark } from "../../../shared/messageBookmark";

const JUMP_BUTTON = ".session-bookmarks-jump:not(:disabled)";

/** Keyboard focus for the bookmarks popover: its first bookmark on opening, then Up and Down between them. */
export function useSessionBookmarksFocus(
  popoverRef: RefObject<HTMLDivElement | null>,
  bookmarks: readonly MessageBookmark[] | undefined,
  busy: boolean,
) {
  const opened = useRef(false);
  const lastRow = useRef(0);

  useEffect(() => {
    const popover = popoverRef.current;
    if (!popover || busy) return;
    // Later runs only replace focus lost to loading or removing a bookmark, so they never take it from another control.
    const focused = document.activeElement;
    if (opened.current && focused !== document.body && focused !== popover) return;
    opened.current = true;
    const row = Array.from(popover.querySelectorAll("li")).slice(0, lastRow.current + 1).at(-1);
    const jump = row?.querySelector<HTMLElement>(JUMP_BUTTON) ?? popover.querySelector<HTMLElement>(JUMP_BUTTON);
    (jump ?? popover).focus();
  }, [popoverRef, bookmarks, busy]);

  /** Remember the focused row, so removing it moves focus to the row that takes its place. */
  const onFocus = (event: FocusEvent<HTMLElement>) => {
    const row = event.target.closest("li");
    if (row) lastRow.current = Array.from(event.currentTarget.children).indexOf(row);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const jumps = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(JUMP_BUTTON));
    const row = (event.target as Element).closest("li");
    const index = jumps.findIndex((jump) => row?.contains(jump));
    (index < 0 ? jumps[0] : jumps[index + step])?.focus();
  };

  return { onFocus, onKeyDown };
}
