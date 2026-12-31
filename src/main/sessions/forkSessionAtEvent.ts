import { agentTurns } from "../../shared/agentTurns";
import type { AgentKind } from "../../shared/agentKind";
import type { Session } from "../../shared/session";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";
import { AGENT_LABELS } from "../../shared/agentLabels";
import { errorMessage } from "../../shared/errorMessage";
import { isHandoffTurn } from "../../shared/isHandoffTurn";
import { nextForkTitle } from "../../shared/nextForkTitle";
import type { AcpSession } from "../acp/session";
import type { SessionCallbacks } from "../acp/SessionCallbacks";
import { newSessionId } from "./newSessionId";
import { todoTurn } from "./todoTurn";
import { finalizeStalledTurns } from "./finalizeStalledTurns";
import { airForkPoint, type AirForkPoint } from "../acp/airForkPoint";
import { clipTurnsThrough } from "../acp/clipTurnsThrough";
import { clipTurnsBeforeInFlight } from "../acp/clipTurnsBeforeInFlight";
import { cloneTurn } from "../acp/cloneTurn";
import { handoffOrigin } from "../handoff/handoffOrigin";
import { turnsSinceHandoff } from "../handoff/turnsSinceHandoff";
import type { ManagedSession } from "./ManagedSession";
import type { SessionEventListener } from "./SessionEventListener";

interface ForkSessionHost {
  getSession(sessionId: string): ManagedSession | undefined;
  getTranscript(sessionId: string): TranscriptTurn[];
  listTitles(): string[];
  ensureSession(session: Session): Promise<AcpSession>;
  /** Reopen the agent session Continue with moved away from; the caller disposes it. */
  attachPriorAgent(
    from: NonNullable<TranscriptItem["handoffFrom"]>,
    cwd: string,
    turns: TranscriptTurn[],
    mcpServersOff?: readonly string[],
  ): Promise<AcpSession>;
  forkSupport(agent: AgentKind): Pick<Session, "supportsFork" | "supportsForkAtMessage">;
  callbacksFor(session: Session): SessionCallbacks;
  setSession(sessionId: string, session: AcpSession): void;
  addSession(session: Session, transcript: TranscriptTurn[]): void;
  setActiveSession(sessionId: string): void;
  emitSessions(): void;
  send: SessionEventListener<"transcript:reset">;
  persist(): Promise<void>;
}

function clipTurns(turns: TranscriptTurn[], eventId: string): TranscriptTurn[] {
  const clipped = clipTurnsThrough(finalizeStalledTurns(turns), eventId);
  if (!clipped) throw new Error("Event not found in this session");
  return clipped;
}

/**
 * Create a forked session. With `eventId`, history ends there; otherwise the full transcript is kept,
 * except a thinking session ends after its last assistant reply.
 * Forking on a user message ends history before its turn and returns that text as a composer draft,
 * so the agent and transcript agree and the message can be edited and resent.
 * A message from before a Continue with forks the agent session that wrote it, with that agent.
 */
export async function forkSessionAtEvent(
  host: ForkSessionHost,
  sessionId: string,
  eventId?: string,
): Promise<Session> {
  const source = host.getSession(sessionId);
  if (!source) throw new Error("Session not found");

  const turns = host.getTranscript(sessionId);
  const origin = eventId ? handoffOrigin(turns, eventId) : null;
  const agent = origin?.agent ?? source.agent;
  let clipped: TranscriptTurn[];
  let forkPoint: AirForkPoint | undefined;
  let draft: string | undefined;
  let cut = !!eventId;
  if (eventId) {
    clipped = clipTurns(turns, eventId);
    const last = clipped.at(-1);
    if (last?.user?.id === eventId) {
      draft = last.user.text;
      clipped = clipped.slice(0, -1);
    }
    // The agent session only holds the turns since the last switch.
    forkPoint = airForkPoint(agentTurns(turnsSinceHandoff(clipped)));
  } else {
    const settled = host.forkSupport(source.agent).supportsForkAtMessage
      ? clipTurnsBeforeInFlight(turns)
      : null;
    clipped = settled ?? turns.map(cloneTurn);
    if (settled) forkPoint = airForkPoint(agentTurns(turnsSinceHandoff(settled)));
    cut = settled !== null;
  }
  // With none of the agent's history, the fork's agent still has to get the todo.
  if (!agentTurns(clipped).length) {
    clipped = clipped.map((turn) => (turn.user?.todo ? todoTurn(turn, "waiting") : turn));
  }

  const sourceSession = origin ? null : await host.ensureSession(source);

  const id = newSessionId();
  const session: ManagedSession = {
    id,
    title: nextForkTitle(source.title, host.listTitles()),
    agent,
    cwd: source.cwd,
    workingFolders: [...source.workingFolders],
    agentSessionId: null,
    status: "connecting",
    error: null,
    createdAt: Date.now(),
    modelConfig: origin ? undefined : source.modelConfig,
    mcpServersOff: source.mcpServersOff,
    tags: source.tags,
    // A fork with none of the current agent's history needs the brief from the last switch.
    handoffPending: forkPoint ? undefined : cut ? (clipped.some(isHandoffTurn) || undefined) : source.handoffPending,
  };
  host.addSession(session, clipped);
  host.setActiveSession(id);
  host.emitSessions();
  host.send("transcript:reset", { sessionId: id, turns: clipped, draft });

  try {
    // The UI hides fork when unsupported; this catches agents whose support was unknown until now.
    const support = host.forkSupport(agent);
    if (!support.supportsFork) throw new Error(`${AGENT_LABELS[agent]} does not support forking`);
    if (eventId && !support.supportsForkAtMessage) {
      throw new Error(`${AGENT_LABELS[agent]} cannot fork from a message`);
    }
    let acp: AcpSession;
    // No assistant message before the fork point leaves no agent history to keep.
    if (cut && !forkPoint) acp = await host.ensureSession(session);
    else {
      // From before a switch: reopen the earlier agent session just long enough to branch from it.
      const agentHistory = agentTurns(turnsSinceHandoff(clipped));
      const from = sourceSession ?? await host.attachPriorAgent(origin!, source.cwd, agentHistory, source.mcpServersOff);
      try {
        acp = await from.forkSibling(id, host.callbacksFor(session), forkPoint, agentHistory);
      } finally {
        if (!sourceSession) await from.dispose();
      }
    }
    host.setSession(id, acp);
    session.agentSessionId = acp.sessionId;
    if (session.status === "connecting") session.status = "ready";
    host.emitSessions();
  } catch (err) {
    session.status = "error";
    session.error = errorMessage(err);
    host.emitSessions();
    // Match createSession: keep the session row and do not reject IPC (Electron
    // replyWithError → console.error can crash the app with write EPIPE).
  }

  await host.persist();
  return session;
}
