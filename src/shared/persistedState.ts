import type { AppSettings } from "./appSettings";
import type { PullRequestSnooze } from "./pullRequestSnooze";
import type { SessionSnooze } from "./sessionSnooze";
import type { SnoozePrompts } from "./snoozePrompts";

export interface PersistedState {
  version: 1;
  /** Active session id, or "" for none. */
  activeTabId: string;
  settings?: Partial<AppSettings>;
  /** Pinned session ids in rail order (top section). */
  pinned: string[];
  /** Unpinned session ids in rail order (below pinned). */
  unpinned: string[];
  /** Pending snoozes by unpinned session id. */
  snoozes?: Record<string, SessionSnooze[]>;
  /** Older builds' single snooze by session id: its end time, PR watch and prompts. Read once, never written. */
  snoozedUntil?: Record<string, number>;
  snoozedPullRequests?: Record<string, PullRequestSnooze>;
  snoozePrompts?: Record<string, SnoozePrompts>;
  /** The Home session, which is also first in `pinned` so older builds still show it on top. */
  homeId?: string;
}
