import { ipcMain } from "electron";
import type { AgentKind } from "../../shared/agentKind";
import type { Workflow } from "../../shared/workflow";
import type { SessionManager } from "../sessions/SessionManager";
import { WorkflowsStore } from "./WorkflowsStore";

/** The saved workflows, and the buttons on a running one's bar. */
export function registerWorkflowIpc(sessions: SessionManager): void {
  const store = new WorkflowsStore();
  ipcMain.handle("workflows:get", () => store.read());
  ipcMain.handle("workflows:agentConfig", (_e, agent: AgentKind, modelValue?: string) =>
    sessions.newSessionDraft.preview(agent, sessions.getSettings().lastCwd, { modelValue }),
  );
  ipcMain.handle("workflows:save", (_e, workflows: Workflow[], revision: string) => store.save(workflows, revision));
  ipcMain.handle("workflows:skip", (_e, sessionId: string) => sessions.workflows.skip(sessionId));
  ipcMain.handle("workflows:retry", (_e, sessionId: string) => sessions.workflows.retry(sessionId));
  ipcMain.handle("workflows:stop", (_e, sessionId: string) => sessions.workflows.stop(sessionId));
}
