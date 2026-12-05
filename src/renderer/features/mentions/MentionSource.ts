import type { Session } from "../../../shared/session";
import type { WorkingFolder } from "../../../shared/workingFolder";

/** Where a composer's `@` mentions come from: its session's files and folders, and the other sessions. */
export interface MentionSource {
  sessionId: string;
  /** Paths inside it are inserted relative to it, the way the agent sees them. */
  cwd: string;
  folders: readonly WorkingFolder[];
  sessions: readonly Session[];
}
