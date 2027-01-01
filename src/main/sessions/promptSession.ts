import { randomUUID } from "node:crypto";
import { formatAgentError } from "../../shared/formatAgentError";
import { getAppSettings } from "../appSettings";
import { pinSessionInLists } from "../railLists/pinSessionInLists";
import type { SessionDeps } from "./SessionDeps";
import { clearUsageLimitResume } from "./clearUsageLimitResume";
import { dropUnopenedAgent } from "./dropUnopenedAgent";
import { recordUnsentTurn } from "./recordUnsentTurn";
import { setSessionStatus } from "./setSessionStatus";
import { UnsentPromptError } from "./UnsentPromptError";

const STOPPED = "Stopped before it was sent";

type PromptOptions = { wait?: boolean; messageId?: string; queue?: boolean; fromUser?: boolean; pin?: boolean };

/**
 * Send a prompt and return its turn id. `wait` blocks until the turn finishes; `queue` holds the prompt behind a
 * running turn instead of steering it. `fromUser` marks a message the user sent: Pin on send may pin it, Stop can call
 * it off while its agent starts, and the transcript keeps it if the agent never gets it. `pin: false` leaves Pin on
 * send out.
 */
export async function promptSession(
  { state, persistence, hydration, agents, clearSnooze }: SessionDeps,
  sessionId: string,
  prompt: string,
  { wait = false, messageId = randomUUID(), queue, fromUser, pin = fromUser }: PromptOptions = {},
): Promise<string> {
  const session = await hydration.ensure(sessionId);
  if (!session) throw new Error("No session");
  const message = { id: messageId, text: prompt, at: Date.now() };
  if (state.switchingAgents.has(sessionId)) throw new Error("The session is switching agents");
  // Any prompt takes over from a pending usage-limit resume.
  clearUsageLimitResume(session);
  // The prompt answers whatever the agent predicted.
  session.promptSuggestion = undefined;
  if (pin && getAppSettings().pinOnSend) {
    clearSnooze(session.id);
    state.railLists = pinSessionInLists(state.railLists, session.id);
  }
  // A message sent instead of an answer skips the agent's questions, so it does not wait behind them.
  if (fromUser) state.agents.get(sessionId)?.skipQuestions();
  state.bumpSession(session.id);
  state.emitSessions();
  if (fromUser && session.sandbox && !session.agentSessionId) {
    // Setting up a sandbox takes a while, so the chat shows the message meanwhile.
    recordUnsentTurn(state, sessionId, message, STOPPED, true);
    persistence.queuePersist();
  }
  try {
    const starting = agents.ensureSession(session);
    const acp = fromUser ? await state.sends.wait(sessionId, starting) : await starting;
    if (!acp) return recordUnsentTurn(state, sessionId, message, STOPPED);
    const turnId = await acp.prompt(prompt, { wait, messageId, queue });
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
    const reason = formatAgentError(error);
    if (!fromUser || state.sessions.get(sessionId) !== session) throw new Error(reason);
    // An agent that starts but can't open its session reports nothing more, which would leave the session connecting.
    if (session.status === "connecting") setSessionStatus(state, sessionId, "error", reason);
    void dropUnopenedAgent(state, sessionId);
    recordUnsentTurn(state, sessionId, message, `Couldn't send: ${reason}`);
    throw new UnsentPromptError(reason);
  } finally {
    await persistence.persist();
  }
}
