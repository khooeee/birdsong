import { useState, useSyncExternalStore } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import { findTranscriptMessage } from "../../../shared/findTranscriptMessage";
import type { TranscriptTurn } from "../../../shared/transcript";
import { EventActionButton } from "../copy/EventActionButton";
import { BookmarkIcon } from "./BookmarkIcon";
import { SessionBookmarksDialog } from "./SessionBookmarksDialog";
import type { SessionBookmarksStore } from "./SessionBookmarksStore";
import "./sessionBookmarks.css";

export function SessionBookmarksButton({ store, turns }: {
  store: SessionBookmarksStore;
  turns: TranscriptTurn[];
}) {
  const [dialog, setDialog] = useState<{ jumpError?: string } | null>(null);
  const { bookmarks } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const onlyBookmark = bookmarks?.length === 1 ? bookmarks[0] : undefined;

  async function openBookmarks() {
    if (onlyBookmark) {
      const { turnId, eventId } = onlyBookmark;
      const turn = turns.find((entry) => entry.id === turnId);
      if (findTranscriptMessage(turn, eventId)) {
        try {
          await window.birdsong.navigateToEvent(store.sessionId, turnId, eventId);
        } catch (error) {
          setDialog({ jumpError: errorMessage(error) });
        }
        return;
      }
    }
    setDialog({});
  }

  return (
    <>
      <EventActionButton label="Bookmarks" hasPopup={onlyBookmark ? undefined : "dialog"}
        onAction={() => void openBookmarks()}>
        <BookmarkIcon filled={Boolean(bookmarks?.length)} />
      </EventActionButton>
      {dialog && (
        <SessionBookmarksDialog store={store} turns={turns} initialError={dialog.jumpError}
          onDismiss={() => setDialog(null)} />
      )}
    </>
  );
}
