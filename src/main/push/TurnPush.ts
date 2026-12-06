import { agentTurns } from "../../shared/agentTurns";
import type { SessionManager } from "../sessions/SessionManager";
import type { PushContent } from "./PushContent";
import type { PushSender } from "./PushSender";
import { turnAlert } from "./turnAlert";

/**
 * Sends an alert when a prompt finishes, or Birdsong adds a notice to a session. An open event stream does not
 * stop it: that stream is one app, and the other phone or tablet may be away. The app that is on screen ignores
 * the banner and keeps the live list.
 */
export class TurnPush {
  constructor(
    private sessions: SessionManager,
    private sender: PushSender,
  ) {
    sessions.subscribe((channel, payload) => {
      if (channel !== "prompt:complete") return;
      const { sessionId, notice } = payload as { sessionId?: unknown; notice?: unknown };
      if (typeof sessionId !== "string") return;
      void this.sender.send(() => this.compose(sessionId, typeof notice === "string" ? notice : undefined));
    });
  }

  private async compose(sessionId: string, notice: string | undefined): Promise<PushContent | null> {
    const session = this.sessions.getSession(sessionId);
    if (!session) return null;
    // A Birdsong notice, such as a snooze ending, is the body in place of the agent's reply.
    if (notice) return { alert: { ...turnAlert(session, undefined), body: notice }, sessionId };
    const turns = await this.sessions.getTranscript(sessionId);
    return { alert: turnAlert(session, agentTurns(turns).at(-1)), sessionId };
  }
}
