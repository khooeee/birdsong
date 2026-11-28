import { agentTurns } from "../../shared/agentTurns";
import type { SessionManager } from "../sessions/SessionManager";
import type { PushContent } from "./PushContent";
import type { PushSender } from "./PushSender";
import { turnAlert } from "./turnAlert";

/**
 * Sends an alert when a prompt finishes. An open event stream does not stop it: that stream is one app, and
 * the other phone or tablet may be away. The app that is on screen ignores the banner and keeps the live list.
 */
export class TurnPush {
  constructor(
    private sessions: SessionManager,
    private sender: PushSender,
  ) {
    sessions.subscribe((channel, payload) => {
      if (channel !== "prompt:complete") return;
      const sessionId = (payload as { sessionId?: unknown }).sessionId;
      if (typeof sessionId === "string") void this.sender.send(() => this.compose(sessionId));
    });
  }

  private async compose(sessionId: string): Promise<PushContent | null> {
    const session = this.sessions.getSession(sessionId);
    if (!session) return null;
    const turns = await this.sessions.getTranscript(sessionId);
    return { alert: turnAlert(session, agentTurns(turns).at(-1)), sessionId };
  }
}
