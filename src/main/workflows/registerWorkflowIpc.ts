import { BrowserWindow, ipcMain } from "electron";
import { readFile } from "node:fs/promises";
import type { AgentKind } from "../../shared/agentKind";
import type { Workflow } from "../../shared/workflow";
import { windowDialog } from "../dialogs/windowDialog";
import type { HostIpc } from "../ipc/HostIpc";
import type { SessionManager } from "../sessions/SessionManager";
import { workflowsPath } from "../storage/userDataPaths";
import { writeFileAtomic } from "../storage/writeFileAtomic";
import { workflowJson } from "./workflowJson";
import { WorkflowsStore } from "./WorkflowsStore";

const filters = [{ name: "Birdsong workflow", extensions: ["json"] }];

/** The saved workflows, starting one in an open session, and the buttons on a running one's bar. */
export function registerWorkflowIpc(ipc: HostIpc, sessions: SessionManager): void {
  const store = new WorkflowsStore();
  ipc.handle("workflows:get", () => store.read());
  ipc.handle("workflows:agentConfig", (_e, agent: AgentKind, modelValue?: string) =>
    sessions.newSessionDraft.preview(agent, sessions.getSettings().lastCwd, { modelValue }),
  );
  ipc.handle("workflows:save", (_e, workflows: Workflow[], revision: string) => store.save(workflows, revision));
  ipcMain.handle("workflows:import", async (event) => {
    const file = await windowDialog.pickOne(BrowserWindow.fromWebContents(event.sender), {
      title: "Import Workflow", properties: ["openFile"], filters,
    });
    return file ? workflowJson.parse(await readFile(file, "utf8")) : null;
  });
  ipcMain.handle("workflows:export", async (event, workflow: Workflow) => {
    const name = workflow.name.replace(/[/\\:\x00-\x1f]/g, "-").replace(/^\.+/, "") || "Workflow";
    const { canceled, filePath } = await windowDialog.save(BrowserWindow.fromWebContents(event.sender), {
      title: "Export Workflow", defaultPath: `${name}.json`, filters,
      properties: ["createDirectory", "showOverwriteConfirmation"],
    });
    if (canceled || !filePath) return;
    if (filePath === workflowsPath()) throw new Error("That file stores all your workflows. Choose a different file.");
    await writeFileAtomic(filePath, workflowJson.stringify(workflow));
  });
  ipc.handle("workflows:start", (_e, sessionId: string, name: string, input: string) =>
    sessions.workflows.startSaved(sessionId, name, input),
  );
  ipc.handle("workflows:skip", (_e, sessionId: string) => sessions.workflows.skip(sessionId));
  ipc.handle("workflows:retry", (_e, sessionId: string) => sessions.workflows.retry(sessionId));
  ipc.handle("workflows:stop", (_e, sessionId: string) => sessions.workflows.stop(sessionId));
}
