import { revealSession } from "../lifecycle/revealSession";
import type { SessionManager } from "../sessions/SessionManager";
import type { OwnWindow } from "../windows/OwnWindow";
import type { EngineAlert } from "./EngineAlert";
import { showDesktopAlert } from "./showDesktopAlert";

/** Shows alerts on this computer's screen. A click opens the session in its own window. */
export function ownWindowAlerts(
  sessions: Pick<SessionManager, "list" | "setActiveTab">, ownWindow: Pick<OwnWindow, "current" | "show">,
): (alert: EngineAlert) => void {
  return ({ sessionId, unlessOpen, ...content }) => {
    if (unlessOpen && ownWindow.current?.isFocused() && sessions.list().activeTabId === sessionId) return;
    showDesktopAlert({ ...content, onClick: () => revealSession(ownWindow, sessions, sessionId) });
  };
}
