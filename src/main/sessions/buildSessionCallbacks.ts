import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";
import type { Session, SessionStatus } from "../../shared/session";
import type { TranscriptTurn } from "../../shared/transcript";
import { getAppSettings } from "../appSettings";
import { notePromptSuggestion } from "./notePromptSuggestion";
import type { SessionCallbacks } from "../acp/SessionCallbacks";
import type { AgentKind } from "../../shared/agentKind";
import type { SessionObserver } from "./SessionObserver";

type CallbackDeps = {
  session: Session;
  send: (channel: string, payload: unknown) => void;
  handleTurn: (sessionId: string, turn: TranscriptTurn) => void;
  handleSubagentTurn: (sessionId: string, subagentId: string, turn: TranscriptTurn) => void;
  removeTurn: (sessionId: string, turnId: string) => void;
  setStatus: (sessionId: string, status: SessionStatus, error: string | null) => void;
  noteUnread: (sessionId: string) => void;
  emitSessions: () => void;
  noteForkSupport: (agent: AgentKind, supported: boolean) => void;
  noteSteeringSupport: (agent: AgentKind, supported: boolean) => void;
  queuePersist: () => void;
  scheduleResume: (session: Session, resetAt: number, retryPrompt?: string) => void;
  cancelResume: (sessionId: string) => boolean;
  askOwners: Map<string, string>;
  observer: () => SessionObserver | null;
  takePromptContext: (sessionId: string) => ReturnType<NonNullable<SessionCallbacks["takePromptContext"]>>;
  noteToolCall: (session: Session, tool: ToolCallUpdate) => void;
};

/** Wire AcpSession callbacks into SessionManager maps + IPC. */
export function buildSessionCallbacks(deps: CallbackDeps): SessionCallbacks {
  const { session } = deps;
  return {
    onPromptStart: () => {
      // A follow-up queued while the previous prompt was running can supersede its resume.
      if (deps.cancelResume(session.id)) deps.queuePersist();
    },
    onPromptComplete: () => {
      deps.noteUnread(session.id);
      const announced = deps.observer()?.promptComplete(session.id) ?? false;
      deps.send("prompt:complete", { sessionId: session.id, announced });
    },
    onUsageLimit: (resetAt, retryPrompt) => {
      deps.scheduleResume(session, resetAt, retryPrompt);
      deps.queuePersist();
    },
    onTurn: (turn) => {
      deps.handleTurn(session.id, turn);
      if (!turn.user && turn.status !== "running") deps.queuePersist();
    },
    onToolCall: (tool) => deps.noteToolCall(session, tool),
    onSubagentTurn: (subagentId, turn) => deps.handleSubagentTurn(session.id, subagentId, turn),
    onTurnRemoved: (turnId) => deps.removeTurn(session.id, turnId),
    onStatus: (status, error) => deps.setStatus(session.id, status, error ?? null),
    onSteeringSupport: (supported) => {
      session.supportsSteering = supported;
      deps.noteSteeringSupport(session.agent, supported);
      deps.emitSessions();
    },
    onForkSupport: (supported) => deps.noteForkSupport(session.agent, supported),
    onUsage: (usage) => {
      session.usage = usage;
      deps.emitSessions();
      deps.queuePersist();
    },
    onModelConfig: (config) => {
      session.modelConfig = config;
      deps.emitSessions();
      deps.queuePersist();
    },
    onPlanningMode: (available, mode) => {
      session.supportsPlanning = available;
      session.planningMode = mode;
      deps.emitSessions();
      deps.queuePersist();
    },
    onTitle: (title) => {
      if (!session.autoTitle) return;
      session.title = title.trim();
      deps.emitSessions();
      deps.queuePersist();
    },
    onPromptSuggestion: (text) => {
      const enabled = getAppSettings().promptSuggestions;
      if (notePromptSuggestion(session, enabled ? text : null)) deps.emitSessions();
    },
    onAvailableCommands: (commands) => {
      session.slashCommands = commands;
      deps.emitSessions();
    },
    onQuestionSettled: (requestId) => {
      deps.askOwners.delete(requestId);
      deps.send("question:settled", { requestId });
      deps.observer()?.questionSettled(requestId);
    },
    onAskQuestion: (req) => {
      deps.askOwners.set(req.requestId, session.id);
      deps.send("ask-question", req);
      deps.observer()?.askQuestion(req);
    },
    onPermissionRequest: (request) => {
      session.permissionRequest = request ?? undefined;
      deps.emitSessions();
      if (!request) return;
      deps.send("permission:requested", { sessionId: session.id, request });
      deps.observer()?.permissionRequested(session.id, request);
    },
    getSessionTitle: () => session.title,
    takePromptContext: () => deps.takePromptContext(session.id),
  };
}
