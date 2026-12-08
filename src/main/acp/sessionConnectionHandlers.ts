import { getAppSettings } from "../appSettings";
import { answerPermission } from "./answerPermission";
import { askUserPermission } from "./askUserPermission";
import type { ConnectHandlers } from "./connectAcpAgent";
import type { PendingPermissions } from "./PendingPermissions";
import type { PendingQuestions } from "./PendingQuestions";
import type { PromptRunner } from "./PromptRunner";
import type { SessionCallbacks } from "./SessionCallbacks";
import type { SessionUpdateRouter } from "./SessionUpdateRouter";

type SessionConnectionHost = {
  /** Read on every call: adopting a warm session rebinds its callbacks. */
  callbacks: () => SessionCallbacks;
  questions: PendingQuestions;
  reviewPlan: (params: Parameters<ConnectHandlers["onPermission"]>[0]) => Awaited<ReturnType<ConnectHandlers["onPermission"]>> | undefined;
  runner: PromptRunner;
  isDisposed: () => boolean;
  noteSystem: (text: string) => void;
  finishPending: (status: string) => void;
  closeConnection: () => void;
  interruptSiblingTurns: (error: string) => void;
  /** The session an ACP session id belongs to: this one or a fork sibling sharing its connection. */
  pipelineFor: (sessionId: string) => {
    updates: SessionUpdateRouter;
    permissions: PendingPermissions;
    noteSystem: (text: string) => void;
  } | null;
};

/** How an AcpSession responds to its agent connection: requests, updates, and disconnects. */
export function sessionConnectionHandlers({
  callbacks,
  questions,
  reviewPlan,
  runner,
  isDisposed,
  noteSystem,
  finishPending,
  closeConnection,
  interruptSiblingTurns,
  pipelineFor,
}: SessionConnectionHost): Omit<ConnectHandlers, "agent" | "cwd" | "mcpServers" | "quiet" | "onConnect"> {
  const interruptTurns = (error: string) => {
    runner.interruptAutonomousTurn();
    interruptSiblingTurns(error);
    finishPending("interrupted");
  };
  return {
    isDisposed,
    onStatus: (status, message) => {
      if (status === "connecting") callbacks().onStatus("connecting");
      else callbacks().onStatus("error", message);
    },
    onPermission: async (params, signal) => {
      const plan = reviewPlan(params);
      if (plan) return plan;
      if (getAppSettings().askAgentPermissions) {
        const target = pipelineFor(params.sessionId);
        return target ? askUserPermission(target, params, signal) : { outcome: { outcome: "cancelled" } };
      }
      const { note, response } = answerPermission(params);
      noteSystem(note);
      return response;
    },
    onAskQuestion: async (params, signal) => {
      if (isDisposed() || runner.stopRequested) return { outcome: "cancelled" };
      noteSystem("Question from agent");
      return questions.request(params, signal);
    },
    onTodosUpdated: () => noteSystem("Todos updated"),
    onSessionUpdate: (sessionId, update) => pipelineFor(sessionId)?.updates.update(sessionId, update),
    onSubagentUpdate: (sessionId, update) => pipelineFor(sessionId)?.updates.lifecycle(sessionId, update),
    onAutonomousTurnUpdate: (update) => pipelineFor(update.sessionId)?.updates.autonomousTurn(update),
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
