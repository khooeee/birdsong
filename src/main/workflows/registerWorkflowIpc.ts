import type { AgentKind } from "../../shared/agentKind";
import type { Workflow } from "../../shared/workflow";
import type { HostIpc } from "../ipc/HostIpc";
import type { SessionManager } from "../sessions/SessionManager";
import { WorkflowsStore } from "./WorkflowsStore";

/** The saved workflows, starting one in an open session, and the buttons on a running one's bar. */
export function registerWorkflowIpc(ipc: HostIpc, sessions: SessionManager): void {
  const store = new WorkflowsStore();
  ipc.handle("workflows:get", () => store.read());
  ipc.handle("workflows:agentConfig", (_e, agent: AgentKind, modelValue?: string) =>
    sessions.newSessionDraft.preview(agent, sessions.getSettings().lastCwd, { modelValue }),
  );
  ipc.handle("workflows:save", (_e, workflows: Workflow[], revision: string) => store.save(workflows, revision));
  ipc.handle("workflows:start", (_e, sessionId: string, name: string, input: string) =>
    sessions.workflows.startSaved(sessionId, name, input),
  );
  ipc.handle("workflows:skip", (_e, sessionId: string) => sessions.workflows.skip(sessionId));
  ipc.handle("workflows:retry", (_e, sessionId: string) => sessions.workflows.retry(sessionId));
  ipc.handle("workflows:stop", (_e, sessionId: string) => sessions.workflows.stop(sessionId));
}
