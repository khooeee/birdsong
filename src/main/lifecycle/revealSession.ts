import { app, type BrowserWindow } from "electron";
import type { SessionManager } from "../sessions/SessionManager";
import { revealWindow } from "./revealWindow";

/** Bring Birdsong to the front for a notification or toast click, showing `sessionId` when given. */
export function revealSession(
  getWindow: () => BrowserWindow | null,
  sessions: Pick<SessionManager, "setActiveTab">,
  sessionId: string | undefined,
): void {
  // A toast click leaves another app frontmost.
  app.focus({ steal: true });
  const win = getWindow();
  if (win) revealWindow(win);
  if (sessionId) void sessions.setActiveTab(sessionId);
}
