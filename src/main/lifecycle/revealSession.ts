import { app } from "electron";
import type { SessionManager } from "../sessions/SessionManager";
import type { OwnWindow } from "../windows/OwnWindow";

/** Bring Birdsong to the front for a notification or toast click, showing `sessionId` when given. Opens its window if it was closed. */
export function revealSession(
  ownWindow: Pick<OwnWindow, "show">,
  sessions: Pick<SessionManager, "setActiveTab">,
  sessionId: string | undefined,
): void {
  // A toast click leaves another app frontmost.
  app.focus({ steal: true });
  ownWindow.show();
  if (sessionId) void sessions.setActiveTab(sessionId);
}
