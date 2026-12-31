import { getAppSettings } from "../appSettings";
import { isRecord } from "../../shared/isRecord";
import { answerPermission } from "./answerPermission";
import { askUserPermission } from "./askUserPermission";
import type { ConnectHandlers } from "./connectAcpAgent";
import type { PendingPermissions } from "./PendingPermissions";
import { cursorQuestionOutcome } from "./cursorQuestionOutcome";
import { questionFromCursor } from "./questionFromCursor";
import { questionFromElicitation } from "./questionFromElicitation";
import type { AgentQuestion } from "../../shared/agentQuestion";
import type { AgentQuestionReply } from "../../shared/agentQuestionReply";
import type { PromptRunner } from "./PromptRunner";
import type { SessionCallbacks } from "./SessionCallbacks";
import type { SessionUpdateRouter } from "./SessionUpdateRouter";

type SessionConnectionHost = {
  /** Read on every call: adopting a warm session rebinds its callbacks. */
  callbacks: () => SessionCallbacks;
  runner: PromptRunner;
  isDisposed: () => boolean;
  noteSystem: (text: string) => void;
  finishPending: (status: string) => void;
  closeConnection: () => void;
  /** Ends what else ran on the connection: background commands, and the turns of fork siblings. */
  endSharedWork: (error: string) => void;
  /** The session an ACP session id belongs to: this one or a fork sibling sharing its connection. */
  pipelineFor: (sessionId: string) => {
    updates: SessionUpdateRouter;
    permissions: PendingPermissions;
    noteSystem: (text: string) => void;
    ask: (question: AgentQuestion, signal?: AbortSignal, keepAfterTurn?: boolean) => Promise<AgentQuestionReply | null>;
  } | null;
};

/** How an AcpSession responds to its agent connection: requests, updates, and disconnects. */
export function sessionConnectionHandlers({
  callbacks,
  runner,
  isDisposed,
  noteSystem,
  finishPending,
  closeConnection,
  endSharedWork,
  pipelineFor,
}: SessionConnectionHost): Omit<ConnectHandlers, "agent" | "cwd" | "mcpServers" | "quiet" | "onConnect"> {
  const interruptTurns = (error: string) => {
    runner.interruptAutonomousTurn();
    endSharedWork(error);
    finishPending("interrupted");
  };
  return {
    isDisposed,
    onStatus: (status, message) => {
      if (status === "connecting") callbacks().onStatus("connecting");
      else callbacks().onStatus("error", message);
    },
    onPermission: async (params, signal) => {
      if (getAppSettings().askAgentPermissions) {
        const target = pipelineFor(params.sessionId);
        return target ? askUserPermission(target, params, signal) : { outcome: { outcome: "cancelled" } };
      }
      const { note, response } = answerPermission(params);
      noteSystem(note);
      return response;
    },
    onAskQuestion: async (params, signal) => {
      const question = questionFromCursor(params);
      const target = pipelineFor(isRecord(params) ? String(params.sessionId ?? "") : "");
      if (!question || !target || isDisposed() || runner.stopRequested) return { outcome: "cancelled" };
      return cursorQuestionOutcome(question, await target.ask(question, signal));
    },
    onElicitation: async (params, signal) => {
      const question = questionFromElicitation(params);
      const target = "sessionId" in params && typeof params.sessionId === "string" ? pipelineFor(params.sessionId) : null;
      if (isDisposed() || runner.stopRequested) return { action: "cancel" };
      // A form Birdsong cannot show, or one not tied to a session, reads to the agent as skipped.
      if (!question || !target) return { action: "decline" };
      const codex = params._meta?.codex;
      // Codex's async question stays open after the turn that asked it finishes.
      const keepAfterTurn = isRecord(codex) && codex.delivery === "async";
      return (await target.ask(question, signal, keepAfterTurn)) ?? { action: "cancel" };
    },
    onTodosUpdated: () => noteSystem("Todos updated"),
    onSessionUpdate: (sessionId, update) => pipelineFor(sessionId)?.updates.update(sessionId, update),
    onSubagentUpdate: (sessionId, update) => pipelineFor(sessionId)?.updates.lifecycle(sessionId, update),
    onAutonomousTurnUpdate: (update) => pipelineFor(update.sessionId)?.updates.autonomousTurn(update),
    onBackgroundTaskUpdate: (sessionId, update) => pipelineFor(sessionId)?.updates.backgroundTask(update),
    onProcessExit: (code) => {
      const error = `Agent exited (code ${code ?? "?"})`;
      interruptTurns(error);
      closeConnection();
      callbacks().onStatus("error", error);
    },
    onConnectionAbort: () => {
      const error = "Agent connection closed";
      interruptTurns(error);
      if (!isDisposed()) callbacks().onStatus("error", error);
    },
    onForkSupport: (supported) => callbacks().onForkSupport(supported),
    configureDelivery: (meta) => runner.configureDelivery(meta),
  };
}
