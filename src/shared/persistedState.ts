import type { AppSettings } from "./appSettings";
import type { PullRequestSnooze } from "./pullRequestSnooze";

export interface PersistedState {
  version: 1;
  /** Active session id, or "" for none. */
  activeTabId: string;
  settings?: Partial<AppSettings>;
  /** Pinned session ids in rail order (top section). */
  pinned: string[];
  /** Unpinned session ids in rail order (below pinned). */
  unpinned: string[];
  /** Scheduled re-pin times by unpinned session id, in epoch milliseconds. */
  snoozedUntil?: Record<string, number>;
  /** GitHub check watches by unpinned session id. */
  snoozedPullRequests?: Record<string, PullRequestSnooze>;
  /** The Home session, which is also first in `pinned` so older builds still show it on top. */
  homeId?: string;
}
