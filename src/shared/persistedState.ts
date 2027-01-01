import type { AppSettings } from "./appSettings";

export interface PersistedState {
  version: 1;
  /** Active session id, or "" for none. */
  activeTabId: string;
  settings?: Partial<AppSettings>;
  /** Pinned session ids in rail order (top section). */
  pinned: string[];
  /** Unpinned session ids in rail order (below pinned). */
  unpinned: string[];
  /**
   * Snoozes by unpinned session id, as saved before each session kept its own in its meta file. Read once to carry
   * them over; never written.
   */
  snoozes?: Record<string, unknown>;
  /** The Home session; not in `pinned`, though the rail shows it first. */
  homeId?: string;
}
