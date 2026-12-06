import { useState, useSyncExternalStore } from "react";
import { EventActionButton } from "../copy/EventActionButton";
import { useFlash } from "../copy/useFlash";
import { BookmarkIcon } from "./BookmarkIcon";
import type { SessionBookmarksStore } from "./SessionBookmarksStore";

export function MessageBookmarkButton({ store, turnId, eventId }: {
  store: SessionBookmarksStore;
  turnId: string;
  eventId: string;
}) {
  const saved = useSyncExternalStore(store.subscribe, () =>
    store.getSnapshot().bookmarks?.some((bookmark) => bookmark.turnId === turnId && bookmark.eventId === eventId));
  const [busy, setBusy] = useState(false);
  const [failed, flash] = useFlash<boolean>();

  async function toggle() {
    setBusy(true);
    try {
      await store.set(turnId, eventId, !saved);
    } catch (error) {
      console.error(error);
      flash(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <EventActionButton
      label={failed ? "Couldn’t update bookmark" : saved ? "Remove Bookmark" : "Bookmark Message"}
      className={failed ? "error" : saved ? "message-bookmarked" : undefined}
      pressed={saved}
      disabled={busy || saved === undefined}
      onAction={() => void toggle()}
    >
      <BookmarkIcon filled={saved} />
    </EventActionButton>
  );
}
