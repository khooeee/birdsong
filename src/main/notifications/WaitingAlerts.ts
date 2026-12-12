import type { BrowserWindow } from "electron";
import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";
import type { AgentQuestion } from "../../shared/agentQuestion";
import { clipText } from "../../shared/clipText";
import { revealSession } from "../lifecycle/revealSession";
import type { PushSender } from "../push/PushSender";
import type { SessionManager } from "../sessions/SessionManager";
import { alertToasts } from "./alertToasts";
import { showNotification } from "./showNotification";

/**
 * Tells the user a session waits on them, for a tool call's approval or an agent's question: a Mac notification
 * unless that session is on screen in the focused window, and a push to every phone and tablet. Both open the session.
 */
export class WaitingAlerts {
  constructor(
    private sessions: SessionManager,
    private push: Pick<PushSender, "send">,
    private getWindow: () => BrowserWindow | null,
  ) {
    sessions.subscribe((channel, payload) => {
      if (channel === "permission:requested") {
        const { sessionId, request } = payload as { sessionId: string; request: AgentPermissionRequest };
        this.alert(sessionId, `Needs approval: ${request.title}`);
      } else if (channel === "question:asked") {
        const { sessionId, question } = payload as { sessionId: string; question: AgentQuestion };
        const label = question.kind === "workflowApproval" ? "Workflow needs approval" : "Question";
        this.alert(sessionId, `${label}: ${question.message}`);
      }
    });
  }

  private alert(sessionId: string, text: string): void {
    const session = this.sessions.getSession(sessionId);
    if (!session) return;
    const title = clipText(session.title.split("\n").find((line) => line.trim()) ?? "Birdsong", 120);
    const body = clipText(text, 120);
    const onScreen = this.getWindow()?.isFocused() && this.sessions.list().activeTabId === sessionId;
    if (!onScreen) {
      const alert = { title, body, onClick: () => revealSession(this.getWindow, this.sessions, sessionId) };
      showNotification(alert, () => alertToasts.show(alert));
    }
    void this.push.send(async () => ({ kind: "turn", alert: { title, body }, sessionId }));
  }
}
