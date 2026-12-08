import type { BrowserWindow } from "electron";
import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";
import { clipText } from "../../shared/clipText";
import { revealSession } from "../lifecycle/revealSession";
import type { PushSender } from "../push/PushSender";
import type { SessionManager } from "../sessions/SessionManager";
import { alertToasts } from "./alertToasts";
import { showNotification } from "./showNotification";

/**
 * Tells the user a session waits for a tool call's approval: a Mac notification unless that session is on screen
 * in the focused window, and a push to every phone and tablet. Both open the session.
 */
export class PermissionAlerts {
  constructor(
    private sessions: SessionManager,
    private push: Pick<PushSender, "send">,
    private getWindow: () => BrowserWindow | null,
  ) {
    sessions.subscribe((channel, payload) => {
      if (channel !== "permission:requested") return;
      const { sessionId, request } = payload as { sessionId: string; request: AgentPermissionRequest };
      this.alert(sessionId, request);
    });
  }

  private alert(sessionId: string, request: AgentPermissionRequest): void {
    const session = this.sessions.getSession(sessionId);
    if (!session) return;
    const title = clipText(session.title.split("\n").find((line) => line.trim()) ?? "Birdsong", 120);
    const body = clipText(`Needs approval: ${request.title}`, 120);
    const onScreen = this.getWindow()?.isFocused() && this.sessions.list().activeTabId === sessionId;
    if (!onScreen) {
      const alert = { title, body, onClick: () => revealSession(this.getWindow, this.sessions, sessionId) };
      showNotification(alert, () => alertToasts.show(alert));
    }
    void this.push.send(async () => ({ kind: "turn", alert: { title, body }, sessionId }));
  }
}
