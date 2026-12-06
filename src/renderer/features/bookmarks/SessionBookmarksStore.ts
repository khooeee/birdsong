import { errorMessage } from "../../../shared/errorMessage";
import { listenerSet } from "../../../shared/listenerSet";
import type { MessageBookmark } from "../../../shared/messageBookmark";

type Snapshot = { bookmarks?: readonly MessageBookmark[]; error?: string };

/** One open session's bookmark state, independent of transcript updates. */
export class SessionBookmarksStore {
  private snapshot: Snapshot = {};
  private loading = false;
  private readonly changes = listenerSet();

  constructor(readonly sessionId: string) {}

  readonly subscribe = this.changes.subscribe;
  readonly getSnapshot = (): Snapshot => this.snapshot;

  async load(): Promise<void> {
    if (this.loading || this.snapshot.bookmarks) return;
    this.loading = true;
    this.update({});
    try {
      this.update({ bookmarks: await window.birdsong.readSessionBookmarks(this.sessionId) });
    } catch (error) {
      this.update({ error: errorMessage(error) });
    } finally {
      this.loading = false;
    }
  }

  async set(turnId: string, eventId: string, saved: boolean): Promise<void> {
    const bookmarks = await window.birdsong.setSessionBookmark(this.sessionId, turnId, eventId, saved);
    this.update({ bookmarks });
  }

  private update(snapshot: Snapshot): void {
    this.snapshot = snapshot;
    this.changes.notify();
  }
}
