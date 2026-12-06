import { formatAgentError } from "../../shared/formatAgentError";
import type { SessionDeps } from "./SessionDeps";
import { clearUsageLimitResume } from "./clearUsageLimitResume";

/**
 * Send a prompt and return its turn id. `wait` blocks until the turn finishes; `queue` holds the prompt behind a
 * running turn instead of steering it.
 */
export async function promptSession(
  { state, persistence, hydration, agents }: SessionDeps,
  sessionId: string,
  prompt: string | { planEventId: string },
  { wait = false, messageId, queue }: { wait?: boolean; messageId?: string; queue?: boolean } = {},
): Promise<string> {
  const session = await hydration.ensure(sessionId);
  if (!session) throw new Error("No session");
  if (state.switchingAgents.has(sessionId)) throw new Error("The session is switching agents");
  // Any prompt takes over from a pending usage-limit resume.
  clearUsageLimitResume(session);
  // The prompt answers whatever the agent predicted.
  session.promptSuggestion = undefined;
  state.bumpSession(session.id);
  state.emitSessions();
  try {
    const acp = await agents.ensureSession(session);
    const turnId = typeof prompt === "string"
      ? await acp.prompt(prompt, { wait, messageId, queue })
      : await acp.buildPlan(prompt.planEventId);
    if (state.agents.get(sessionId) !== acp) return turnId;
    if (session.interrupted) {
      session.interrupted = undefined;
      state.emitSessions();
    }
    if (session.agentSessionId !== acp.sessionId) {
      session.agentSessionId = acp.sessionId;
      state.emitSessions();
    }
    return turnId;
  } catch (error) {
    throw new Error(formatAgentError(error));
  } finally {
    await persistence.persist();
  }
}
