import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import { findTranscriptMessage } from "../../../shared/findTranscriptMessage";
import type { TranscriptTurn } from "../../../shared/transcript";
import { EventActionButton } from "../copy/EventActionButton";
import { BookmarkIcon } from "./BookmarkIcon";
import { SessionBookmarksPopover } from "./SessionBookmarksPopover";
import type { SessionBookmarksStore } from "./SessionBookmarksStore";
import "./sessionBookmarks.css";

export function SessionBookmarksButton({ store, turns }: {
  store: SessionBookmarksStore;
  turns: TranscriptTurn[];
}) {
  const [popover, setPopover] = useState<{ jumpError?: string } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const closePopover = useCallback(() => setPopover(null), []);
  const { bookmarks } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const onlyBookmark = bookmarks?.length === 1 ? bookmarks[0] : undefined;
  const hasPopup = popover || !onlyBookmark ? "dialog" : undefined;

  async function openBookmarks() {
    if (popover) {
      closePopover();
      return;
    }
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

  return (
    <div ref={rootRef} className="session-bookmarks">
      <EventActionButton label="Bookmarks" hasPopup={hasPopup} expanded={hasPopup ? Boolean(popover) : undefined}
        onAction={() => void openBookmarks()}>
        <BookmarkIcon filled={Boolean(bookmarks?.length)} />
      </EventActionButton>
      {popover && (
        <SessionBookmarksPopover containerRef={rootRef} store={store} turns={turns}
          initialError={popover.jumpError} onDismiss={closePopover} />
      )}
    </div>
  );
}
