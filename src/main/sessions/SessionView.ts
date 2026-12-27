import type { ActiveTabId } from "../../shared/activeTabId";

/** What one window shows: this computer's own, or one on another computer that is connected to this one. */
export interface SessionView {
  activeTabId: ActiveTabId;
}
