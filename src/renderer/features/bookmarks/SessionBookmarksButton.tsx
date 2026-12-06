import { useState, useSyncExternalStore } from "react";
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
  const [open, setOpen] = useState(false);
  const { bookmarks, error } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const showButton = Boolean(bookmarks?.length || error);

  return (
    <>
      {showButton && (
        <EventActionButton label={error ? "Bookmarks unavailable" : "Bookmarks"} hasPopup="dialog"
          onAction={() => setOpen(true)}>
          <BookmarkIcon />
        </EventActionButton>
      )}
      {open && <SessionBookmarksDialog store={store} turns={turns} onDismiss={() => setOpen(false)} />}
    </>
  );
}
