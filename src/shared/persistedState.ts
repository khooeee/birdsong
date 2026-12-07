import type { AppSettings } from "./appSettings";
import type { SessionSnooze } from "./sessionSnooze";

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
  /** The Home session, which is also first in `pinned` so older builds still show it on top. */
  homeId?: string;
}
