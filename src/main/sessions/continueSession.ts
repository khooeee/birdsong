import type { AgentKind } from "../../shared/agentKind";
import { continueTitle } from "../../shared/continueTitle";
import { errorMessage } from "../../shared/errorMessage";
import type { Session } from "../../shared/session";
import { handoffBrief } from "../handoff/handoffBrief";
import { handoffTurn } from "../handoff/handoffTurn";
import { finalizeStalledTurns } from "./finalizeStalledTurns";
import { recordTurn } from "./recordTurn";
import type { SessionDeps } from "./SessionDeps";
import { setActiveTab } from "./setActiveTab";
import { setSessionStatus } from "./setSessionStatus";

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
  focus: boolean,
): Promise<Session> {
  const { state } = deps;
  if (state.switchingAgents.has(sessionId)) throw new Error("The session is already switching agents");
  state.switchingAgents.add(sessionId);
  try {
    return await switchAgent(deps, stop, sessionId, agent, focus);
  } finally {
    state.switchingAgents.delete(sessionId);
  }
}

async function switchAgent(
  deps: SessionDeps,
  stop: (sessionId: string) => Promise<void>,
  sessionId: string,
  agent: AgentKind,
  focus: boolean,
): Promise<Session> {
  const { state, persistence, hydration, agents } = deps;
  const session = (await hydration.ensure(sessionId)) ? state.sessions.get(sessionId) : undefined;
  if (!session) throw new Error("Session not found");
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
  recordTurn(state, sessionId, handoffTurn(agent, from, handoffBrief(session, session.agent, turns)));

  const planning = !!session.planningMode;
  // Model, effort, commands and usage belong to the old agent; the new one reports its own.
  Object.assign(session, {
    agent,
    agentSessionId: null,
    title: continueTitle(session.title, agent),
    status: "connecting",
    error: null,
    modelConfig: undefined,
    usage: undefined,
    slashCommands: undefined,
    supportsSteering: undefined,
    supportsPlanning: undefined,
    planningMode: undefined,
    promptSuggestion: undefined,
    paused: undefined,
    handoffPending: true,
  } satisfies Partial<typeof session>);
  if (focus) await setActiveTab(deps, sessionId);
  state.emitSessions();
  await persistence.persist();

  try {
    const acp = await agents.ensureSession(session, { duringHandoff: true });
    // Plan mode carries over when the new agent has one.
    if (planning) await acp.setPlanningMode(true).catch(() => undefined);
  } catch (error) {
    setSessionStatus(state, sessionId, "error", errorMessage(error));
  }
  await persistence.persist();
  return state.sessionPayload(session);
}
