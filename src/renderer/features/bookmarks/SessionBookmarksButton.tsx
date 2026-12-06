import { useState } from "react";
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

  return (
    <>
      <EventActionButton label="Bookmarks" hasPopup="dialog" onAction={() => setOpen(true)}>
        <BookmarkIcon filled />
      </EventActionButton>
      {open && <SessionBookmarksDialog store={store} turns={turns} onDismiss={() => setOpen(false)} />}
    </>
  );
}
