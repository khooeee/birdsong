import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import { findTranscriptMessage } from "../../../shared/findTranscriptMessage";
import type { MessageBookmark } from "../../../shared/messageBookmark";
import type { TranscriptTurn } from "../../../shared/transcript";
import { formatDetailTimestamp } from "../settings/formatDetailTimestamp";
import { dialogOpen } from "../shortcuts/dialogOpen";
import { isBareEscape } from "../shortcuts/isBareEscape";
import type { SessionBookmarksStore } from "./SessionBookmarksStore";
import { useSessionBookmarksFocus } from "./useSessionBookmarksFocus";

export function SessionBookmarksPopover({ containerRef, store, turns, initialError = "", onDismiss }: {
  containerRef: RefObject<HTMLDivElement | null>;
  store: SessionBookmarksStore;
  turns: TranscriptTurn[];
  initialError?: string;
  onDismiss: () => void;
}) {
  const { bookmarks, error: loadError } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const turnsById = useMemo(() => new Map(turns.map((turn) => [turn.id, turn])), [turns]);
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listFocus = useSessionBookmarksFocus(popoverRef, bookmarks, busy);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) onDismiss();
    };
    const onKey = (event: KeyboardEvent) => {
      if (!isBareEscape(event) || dialogOpen()) return;
      event.preventDefault();
      event.stopPropagation();
      onDismiss();
    };
    window.addEventListener("mousedown", onPointerDown);
    // Captured, so this Escape never reaches the app's own, which would stop the agent.
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [containerRef, onDismiss]);

  async function act(bookmark: MessageBookmark, remove: boolean) {
    setBusy(true);
    setError("");
    try {
      const { turnId, eventId } = bookmark;
      if (remove) {
        await store.set(turnId, eventId, false);
      } else {
        await window.birdsong.navigateToEvent(store.sessionId, turnId, eventId);
        onDismiss();
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={popoverRef} className="session-bookmarks-popover" role="dialog" aria-label="Bookmarks" tabIndex={-1}>
      <h2>Bookmarks</h2>
      {loadError && (
        <>
          <p className="session-bookmarks-error" role="alert">Couldn’t load bookmarks. {loadError}</p>
          <button type="button" className="btn" onClick={() => void store.load()}>Try again</button>
        </>
      )}
      {!bookmarks && !loadError && <p role="status">Loading bookmarks…</p>}
      {bookmarks?.length === 0 && <p>No bookmarks in this session.</p>}
      {!!bookmarks?.length && (
        <ul className="session-bookmarks-list" {...listFocus}>
          {bookmarks.map((bookmark) => {
            const available = !!findTranscriptMessage(turnsById.get(bookmark.turnId), bookmark.eventId);
            return (
              <li key={JSON.stringify([bookmark.turnId, bookmark.eventId])}>
                <button type="button" className="session-bookmarks-jump" disabled={busy || !available}
                  onClick={() => void act(bookmark, false)}>
                  <span className="session-bookmarks-meta">
                    {bookmark.role === "user" ? "Prompt" : "Reply"} · {formatDetailTimestamp(bookmark.at)}
                    {available ? "" : " · Message unavailable"}
                  </span>
                  <span className="session-bookmarks-preview">{bookmark.preview || "No text preview"}</span>
                </button>
                <button type="button" className="btn session-bookmarks-remove" disabled={busy}
                  onClick={() => void act(bookmark, true)}>
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {error && <p className="session-bookmarks-error" role="alert">{error}</p>}
    </div>
  );
}
