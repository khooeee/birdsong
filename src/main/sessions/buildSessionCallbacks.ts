import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";
import type { Session, SessionStatus } from "../../shared/session";
import type { TranscriptTurn } from "../../shared/transcript";
import { getAppSettings } from "../appSettings";
import { notePromptSuggestion } from "./notePromptSuggestion";
import type { SessionCallbacks } from "../acp/SessionCallbacks";
import type { BackgroundTasks } from "../acp/backgroundTasks/BackgroundTasks";
import { USAGE_LIMIT_REPLY_RESOLVERS } from "../acp/usageLimitReplyResolvers";
import type { AgentKind } from "../../shared/agentKind";
import type { SessionObserver } from "./SessionObserver";
import type { SessionEventListener } from "./SessionEventListener";

type CallbackDeps = {
  session: Session;
  send: SessionEventListener;
  handleTurn: (sessionId: string, turn: TranscriptTurn) => void;
  handleSubagentTurn: (sessionId: string, subagentId: string, turn: TranscriptTurn) => void;
  removeTurn: (sessionId: string, turnId: string) => void;
  setStatus: (sessionId: string, status: SessionStatus, error: string | null) => void;
  noteUnread: (sessionId: string) => void;
  /** A turn that finishes without the unread dot, sound or alert. */
  isQuietTurn: (sessionId: string) => boolean;
  emitSessions: () => void;
  noteForkSupport: (agent: AgentKind, supported: boolean) => void;
  noteSteeringSupport: (agent: AgentKind, supported: boolean) => void;
  queuePersist: () => void;
  usageLimitReached: (session: Session, resetAt: number | null, retryPrompt?: string) => void;
  agentWorked: (agent: AgentKind) => void;
  cancelResume: (sessionId: string) => boolean;
  observer: () => SessionObserver | null;
  takePromptContext: (sessionId: string) => ReturnType<NonNullable<SessionCallbacks["takePromptContext"]>>;
  noteBackgroundTasks: (session: Session, tasks: BackgroundTasks) => void;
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
    onPromptComplete: (turn) => {
      // Before the completion goes out, so nothing waiting on the session takes it for finished.
      const limit = turn ? USAGE_LIMIT_REPLY_RESOLVERS[session.agent]?.(turn) : null;
      if (limit) {
        deps.usageLimitReached(session, limit.resetAt, limit.retryPrompt ? turn?.user?.text : undefined);
        deps.queuePersist();
      } else {
        deps.agentWorked(session.agent);
      }
      if (deps.isQuietTurn(session.id)) return;
      deps.noteUnread(session.id);
      const announced = turn ? deps.observer()?.promptComplete(session.id, turn) ?? false : false;
      deps.send("prompt:complete", { sessionId: session.id, announced });
    },
    onUsageLimit: (resetAt, retryPrompt) => {
      deps.usageLimitReached(session, resetAt, retryPrompt);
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
    onQuestion: (question) => {
      session.question = question ?? undefined;
      deps.emitSessions();
      if (!question) return;
      deps.send("question:asked", { sessionId: session.id, question });
      deps.observer()?.questionAsked(session.id, question);
    },
    cronRun: () => !!session.cron,
    onPermissionRequest: (request) => {
      session.permissionRequest = request ?? undefined;
      deps.emitSessions();
      if (!request) return;
      deps.send("permission:requested", { sessionId: session.id, request });
      deps.observer()?.permissionRequested(session.id, request);
    },
    onBackgroundTasks: (tasks) => deps.noteBackgroundTasks(session, tasks),
    getSessionTitle: () => session.title,
    takePromptContext: () => deps.takePromptContext(session.id),
  };
}
