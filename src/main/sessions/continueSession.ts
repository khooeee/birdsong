import type { AgentKind } from "../../shared/agentKind";
import { errorMessage } from "../../shared/errorMessage";
import type { Session } from "../../shared/session";
import { handoffBrief } from "../handoff/handoffBrief";
import { handoffTurn } from "../handoff/handoffTurn";
import { finalizeStalledTurns } from "./finalizeStalledTurns";
import { recordTurn } from "./recordTurn";
import type { SessionDeps } from "./SessionDeps";
import type { SessionView } from "./SessionView";
import { setActiveTab } from "./setActiveTab";
import { setSessionStatus } from "./setSessionStatus";

type ContinueOptions = {
  /** The window that shows the session next, if any. */
  view: SessionView | null;
  /** Why it switched by itself, added to the "Continued with …" line. */
  reason?: string;
};

/**
 * Continue with: the same session carries on with another agent. The old agent stops, and its agent session is
 * remembered in a "Continued with …" turn so forks from before the switch still branch from it. That turn holds a
 * brief of the work so far, which the next prompt carries to the new agent.
 */
export async function continueSession(
  deps: SessionDeps,
  /** Stops the running turn and calls off a pending usage-limit resume. */
  stop: (sessionId: string) => Promise<void>,
  sessionId: string,
  agent: AgentKind,
  options: ContinueOptions,
): Promise<Session> {
  const { state } = deps;
  if (state.switchingAgents.has(sessionId)) throw new Error("The session is already switching agents");
  state.switchingAgents.add(sessionId);
  try {
    return await switchAgent(deps, stop, sessionId, agent, options);
  } finally {
    state.switchingAgents.delete(sessionId);
  }
}

async function switchAgent(
  deps: SessionDeps,
  stop: (sessionId: string) => Promise<void>,
  sessionId: string,
  agent: AgentKind,
  { view, reason }: ContinueOptions,
): Promise<Session> {
  const { state, persistence, hydration, agents } = deps;
  const session = (await hydration.ensure(sessionId)) ? state.sessions.get(sessionId) : undefined;
  if (!session) throw new Error("Session not found");
  if (session.sandbox) throw new Error("Sandbox sessions use Claude only.");
  if (!session.cwd.trim()) throw new Error("The session has no folder to continue in");
  if (session.agent === agent) return state.sessionPayload(session);

  await stop(sessionId);
  const previous = state.agents.get(sessionId);
  const priorAgentSessionId = previous?.sessionId ?? session.agentSessionId;
  await previous?.dispose();
  state.agents.delete(sessionId);
  if (state.sessions.get(sessionId) !== session) throw new Error("Session not found");

  const saved = state.transcripts.get(sessionId) ?? [];
  const turns = finalizeStalledTurns(saved);
  state.transcripts.set(sessionId, turns);
  if (turns !== saved) state.pushTranscript(sessionId);
  const from = {
    agent: session.agent,
    agentSessionId: priorAgentSessionId,
    supportsForkAtMessage: state.forkSupport.flags(session.agent).supportsForkAtMessage,
  };
  recordTurn(state, sessionId, handoffTurn(agent, from, handoffBrief(session, session.agent, turns), reason));

  // Model, effort, commands and usage belong to the old agent; the new one reports its own.
  state.backgroundTasks.reset(session);
  Object.assign(session, {
    agent,
    agentSessionId: null,
    status: "connecting",
    error: null,
    modelConfig: undefined,
    legacyAgentMode: undefined,
    usage: undefined,
    slashCommands: undefined,
    supportsSteering: undefined,
    promptSuggestion: undefined,
    permissionRequest: undefined,
    question: undefined,
    backgroundTasks: undefined,
    interrupted: undefined,
    handoffPending: true,
  } satisfies Partial<typeof session>);
  if (view) await setActiveTab(deps, sessionId, view);
  state.emitSessions();
  await persistence.persist();

  try {
    await agents.ensureSession(session, { duringHandoff: true });
  } catch (error) {
    setSessionStatus(state, sessionId, "error", errorMessage(error));
  }
  await persistence.persist();
  return state.sessionPayload(session);
}
