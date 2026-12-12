import { formatAgentError } from "../../shared/formatAgentError";
import { isSessionSnoozed } from "../../shared/isSessionSnoozed";
import { getAppSettings } from "../appSettings";
import { pinSessionInLists } from "../railLists/pinSessionInLists";
import type { SessionDeps } from "./SessionDeps";
import { clearUsageLimitResume } from "./clearUsageLimitResume";

type PromptOptions = { wait?: boolean; messageId?: string; queue?: boolean; fromUser?: boolean };

/**
 * Send a prompt and return its turn id. `wait` blocks until the turn finishes; `queue` holds the prompt behind a
 * running turn instead of steering it. `fromUser` marks a message the user sent, which Pin on send may pin.
 */
export async function promptSession(
  { state, persistence, hydration, agents }: SessionDeps,
  sessionId: string,
  prompt: string | { planEventId: string },
  { wait = false, messageId, queue, fromUser }: PromptOptions = {},
): Promise<string> {
  const session = await hydration.ensure(sessionId);
  if (!session) throw new Error("No session");
  if (state.switchingAgents.has(sessionId)) throw new Error("The session is switching agents");
  // Any prompt takes over from a pending usage-limit resume.
  clearUsageLimitResume(session);
  // The prompt answers whatever the agent predicted.
  session.promptSuggestion = undefined;
  // Pinning would end a snooze and drop its prompt, so snoozed sessions stay snoozed.
  if (fromUser && getAppSettings().pinOnSend && !isSessionSnoozed(session)) {
    state.railLists = pinSessionInLists(state.railLists, session.id);
  }
  // A message sent instead of an answer skips the agent's questions, so it does not wait behind them.
  if (fromUser) state.agents.get(sessionId)?.skipQuestions();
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
