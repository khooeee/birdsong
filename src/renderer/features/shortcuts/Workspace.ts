import type { ActiveTabId } from "../../../shared/activeTabId";
import type { Session } from "../../../shared/session";

/** What the workspace shortcuts act on: the rail's sessions and the open one. */
export interface Workspace {
  pinned: Session[];
  unpinned: Session[];
  activeTabId: ActiveTabId;
  activeSession: Session | null;
  selectTab: (id: string) => void;
  /** A window that takes over the workspace, such as New Session, is open. */
  blocked: boolean;
}
