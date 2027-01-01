import { formatAgentError } from "../../shared/formatAgentError";
import type { Session } from "../../shared/session";
import { dropUnopenedAgent } from "./dropUnopenedAgent";
import { promptSession } from "./promptSession";
import type { SessionDeps } from "./SessionDeps";
import { setSessionStatus } from "./setSessionStatus";
import { UnsentPromptError } from "./UnsentPromptError";

/**
 * Start Claude in a session's sandbox, setting the sandbox up first when it isn't ready, and send `message` if there is
 * one. The session shows what went wrong, and Stop calls it off.
 */
export async function startSandbox(
  deps: SessionDeps, session: Session, message?: { text: string; id?: string },
): Promise<void> {
  const { state, persistence, agents } = deps;
  setSessionStatus(state, session.id, "connecting", null);
  if (message) {
    // New Session has its own Pin checkbox, so Pin on send stays out of it.
    await promptSession(deps, session.id, message.text, { messageId: message.id, fromUser: true, pin: false })
      .catch((error: unknown) => {
        if (!(error instanceof UnsentPromptError)) throw error;
      });
    return;
  }
  try {
    await state.sends.wait(session.id, agents.ensureSession(session));
  } catch (error) {
    if (state.sessions.get(session.id) !== session) return;
    setSessionStatus(state, session.id, "error", formatAgentError(error));
    void dropUnopenedAgent(state, session.id);
  } finally {
    await persistence.persist();
  }
}
