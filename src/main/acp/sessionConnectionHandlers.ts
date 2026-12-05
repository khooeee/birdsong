import { answerPermission } from "./answerPermission";
import type { ConnectHandlers } from "./connectAcpAgent";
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
  routerFor: (sessionId: string) => SessionUpdateRouter | null;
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
  routerFor,
}: SessionConnectionHost): Omit<ConnectHandlers, "agent" | "cwd" | "mcpServers" | "quiet" | "onConnect"> {
  return {
    isDisposed,
    onStatus: (status, message) => {
      if (status === "connecting") callbacks().onStatus("connecting");
      else callbacks().onStatus("error", message);
    },
    onPermission: async (params) => {
      const plan = reviewPlan(params);
      if (plan) return plan;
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
    onSessionUpdate: (sessionId, update) => routerFor(sessionId)?.update(sessionId, update),
    onSubagentUpdate: (sessionId, update) => routerFor(sessionId)?.lifecycle(sessionId, update),
    onAutonomousTurnUpdate: (update) => routerFor(update.sessionId)?.autonomousTurn(update),
    onProcessExit: (code) => {
      const error = `Agent exited (code ${code ?? "?"})`;
      runner.interruptAutonomousTurn();
      interruptSiblingTurns(error);
      finishPending("interrupted");
      closeConnection();
      callbacks().onStatus("error", error);
    },
    onConnectionAbort: () => {
      const error = "Agent connection closed";
      runner.interruptAutonomousTurn();
      interruptSiblingTurns(error);
      finishPending("interrupted");
      if (!isDisposed()) callbacks().onStatus("error", error);
    },
    onForkSupport: (supported) => callbacks().onForkSupport(supported),
    configureDelivery: (meta) => runner.configureDelivery(meta),
  };
}
