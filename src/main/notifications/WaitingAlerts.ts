import type { PushSender } from "../push/PushSender";
import type { SessionManager } from "../sessions/SessionManager";
import type { EngineAlert } from "./EngineAlert";
import { waitingAlert } from "./waitingAlert";

/**
 * Tells the user a session waits on them: on this computer unless that session is on screen in the focused window,
 * and with a push to every phone and tablet. Both open the session.
 */
export class WaitingAlerts {
  constructor(
    sessions: SessionManager, push: Pick<PushSender, "send">, showAlert: ((alert: EngineAlert) => void) | undefined,
  ) {
    sessions.subscribe((...event) => {
      const alert = waitingAlert(event, (id) => sessions.getSession(id));
      if (!alert) return;
      const { sessionId, title, body } = alert;
      showAlert?.({ ...alert, unlessOpen: true });
      void push.send(async () => ({ kind: "turn", alert: { title, body }, sessionId }));
    });
  }
}
