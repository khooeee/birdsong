import { revealSession } from "../lifecycle/revealSession";
import type { PushSender } from "../push/PushSender";
import type { SessionManager } from "../sessions/SessionManager";
import type { OwnWindow } from "../windows/OwnWindow";
import { showDesktopAlert } from "./showDesktopAlert";
import { waitingAlert } from "./waitingAlert";

/**
 * Tells the user a session waits on them: a Mac notification unless that session is on screen in the focused window,
 * and a push to every phone and tablet. Both open the session.
 */
export class WaitingAlerts {
  constructor(sessions: SessionManager, push: Pick<PushSender, "send">, ownWindow: OwnWindow) {
    sessions.subscribe((...event) => {
      const alert = waitingAlert(event, (id) => sessions.getSession(id));
      if (!alert) return;
      const { sessionId, title, body } = alert;
      const onScreen = ownWindow.current?.isFocused() && sessions.list().activeTabId === sessionId;
      if (!onScreen) showDesktopAlert({ title, body, onClick: () => revealSession(ownWindow, sessions, sessionId) });
      void push.send(async () => ({ kind: "turn", alert: { title, body }, sessionId }));
    });
  }
}
