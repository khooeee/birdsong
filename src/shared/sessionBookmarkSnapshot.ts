import type { MessageBookmark } from "./messageBookmark";

/** A session's newest-first bookmarks with a revision shared by HTTP, IPC and live events. */
export interface SessionBookmarkSnapshot {
  bookmarks: MessageBookmark[];
  revision: number;
}
