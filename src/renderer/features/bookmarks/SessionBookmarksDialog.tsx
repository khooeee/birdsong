import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { errorMessage } from "../../../shared/errorMessage";
import { findTranscriptMessage } from "../../../shared/findTranscriptMessage";
import type { MessageBookmark } from "../../../shared/messageBookmark";
import type { TranscriptTurn } from "../../../shared/transcript";
import { formatDetailTimestamp } from "../settings/formatDetailTimestamp";
import type { SessionBookmarksStore } from "./SessionBookmarksStore";
import "../modals/modal.css";

export function SessionBookmarksDialog({ store, turns, initialError = "", onDismiss }: {
  store: SessionBookmarksStore;
  turns: TranscriptTurn[];
  initialError?: string;
  onDismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { bookmarks, error: loadError } = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const turnsById = useMemo(() => new Map(turns.map((turn) => [turn.id, turn])), [turns]);
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  useEffect(() => { dialog.current?.showModal(); }, []);

  async function act(bookmark: MessageBookmark, remove: boolean) {
    setBusy(true);
    setError("");
    try {
      const { turnId, eventId } = bookmark;
      if (remove) {
        await store.set(turnId, eventId, false);
      } else {
        await window.birdsong.navigateToEvent(store.sessionId, turnId, eventId);
        dialog.current?.close();
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="session-bookmarks-dialog" aria-labelledby="session-bookmarks-title" onClose={onDismiss}>
      <div className="modal">
        <h2 id="session-bookmarks-title">Bookmarks</h2>
        {loadError && (
          <>
            <p className="session-bookmarks-error" role="alert">Couldn’t load bookmarks. {loadError}</p>
            <button type="button" className="btn" onClick={() => void store.load()}>Try again</button>
          </>
        )}
        {!bookmarks && !loadError && <p role="status">Loading bookmarks…</p>}
        {bookmarks?.length === 0 && <p>No bookmarks in this session.</p>}
        {!!bookmarks?.length && (
          <ul className="session-bookmarks-list">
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
                  <button type="button" className="btn" disabled={busy} onClick={() => void act(bookmark, true)}>
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {error && <p className="session-bookmarks-error" role="alert">{error}</p>}
        <div className="session-bookmarks-footer">
          <button type="button" className="btn" autoFocus onClick={() => dialog.current?.close()}>Close</button>
        </div>
      </div>
    </dialog>
  );
}
