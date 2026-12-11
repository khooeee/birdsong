import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import { findTranscriptMessage } from "../../../shared/findTranscriptMessage";
import type { TranscriptTurn } from "../../../shared/transcript";
import { EventActionButton } from "../copy/EventActionButton";
import { useRailMode } from "../explorer/useRailMode";
import { restoreFocus } from "../shortcuts/restoreFocus";
import { useKeybindingHints } from "../shortcuts/useKeybindingHints";
import { BookmarkIcon } from "./BookmarkIcon";
import { SessionBookmarksPopover } from "./SessionBookmarksPopover";
import type { SessionBookmarksStore } from "./SessionBookmarksStore";
import { useSessionBookmarksCommand } from "./useSessionBookmarksCommand";
import "./sessionBookmarks.css";

export function SessionBookmarksButton({ store, turns }: {
  store: SessionBookmarksStore;
  turns: TranscriptTurn[];
}) {
  const [popover, setPopover] = useState<{ jumpError?: string } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const openedFrom = useRef<Element | null>(null);
  const closePopover = useCallback(() => {
    setPopover(null);
    const focused = document.activeElement;
    if (focused === document.body || rootRef.current?.contains(focused)) restoreFocus(openedFrom.current);
  }, []);
  const { bookmarks } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const onlyBookmark = bookmarks?.length === 1 ? bookmarks[0] : undefined;
  const hasPopup = popover || !onlyBookmark ? "dialog" : undefined;
  const hint = useKeybindingHints()("openBookmarks", "Bookmarks");
  const mode = useRailMode();

  // The chat stays mounted but hidden in the other modes, where an open popover would still take Escape.
  useEffect(() => {
    if (mode !== "sessions") setPopover(null);
  }, [mode]);

  async function openBookmarks() {
    if (popover) {
      closePopover();
      return;
    }
    openedFrom.current = document.activeElement;
    if (onlyBookmark) {
      const { turnId, eventId } = onlyBookmark;
      const turn = turns.find((entry) => entry.id === turnId);
      if (findTranscriptMessage(turn, eventId)) {
        try {
          await window.birdsong.navigateToEvent(store.sessionId, turnId, eventId);
        } catch (error) {
          setPopover({ jumpError: errorMessage(error) });
        }
        return;
      }
    }
    setPopover({});
  }

  useSessionBookmarksCommand(() => void openBookmarks());

  return (
    <div ref={rootRef} className="session-bookmarks">
      <EventActionButton label="Bookmarks" tooltip={hint.tooltip} keys={hint.keys} hasPopup={hasPopup}
        expanded={hasPopup ? Boolean(popover) : undefined} onAction={() => void openBookmarks()}>
        <BookmarkIcon filled={Boolean(bookmarks?.length)} />
      </EventActionButton>
      {popover && (
        <SessionBookmarksPopover containerRef={rootRef} store={store} turns={turns}
          initialError={popover.jumpError} onDismiss={closePopover} />
      )}
    </div>
  );
}
