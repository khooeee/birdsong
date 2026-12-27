import { BrowserWindow, ipcMain } from "electron";
import { themeSettingsStore } from "./storage/themeSettingsStore";
import type { ThemeSettings } from "../shared/themeSettings";
import { addRequestedSnooze } from "./sessions/addRequestedSnooze";
import { readClipboardPng } from "./images/readClipboardPng";
import { savePastedImage } from "./images/savePastedImage";
import { availableAgents } from "./acp/availableAgents";
import { usageAgents } from "./usage/usageAgents";
import { readAgentUsage } from "./usage/readAgentUsage";
import { consumeCodexResetCredit } from "./usage/codex/consumeCodexResetCredit";
import { readAgentHealth } from "./agentHealth/readAgentHealth";
import { updateAgentCli } from "./agentHealth/updateAgentCli";
import { showEditContextMenu } from "./contextMenus/showEditContextMenu";
import { showComposerContextMenu } from "./contextMenus/showComposerContextMenu";
import { showImageContextMenu } from "./contextMenus/showImageContextMenu";
import { resolveFolderPickerStart } from "./files/resolveFolderPickerStart";
import { confirmCreateFolder } from "./files/confirmCreateFolder";
import type { HostIpc } from "./ipc/HostIpc";
import { githubHosts } from "./github/githubHosts";
import { withoutOwnSettings } from "./desktopHost/withoutOwnSettings";
import type { SessionManager } from "./sessions/SessionManager";
import { openSessionFolder } from "./sessions/openSessionFolder";
import { submitComposerEntry } from "./sessions/submitComposerEntry";
import type { ControlServer } from "./control/ControlServer";
import type { AppWindows } from "./windows/AppWindows";
import { setKeybindingRecording } from "./appMenu/installKeybindingDispatch";
import type { AppSettings } from "../shared/appSettings";
import type { AgentKind } from "../shared/agentKind";
import type { ConfigMenuCategory } from "../shared/configMenuCategory";
import type { HistoryLimits } from "../shared/historyLimits";
import type { CreateSessionInput } from "../shared/createSessionInput";
import type { EditContextMenuOptions } from "../shared/editContextMenuOptions";
import { checkMcpServers } from "./mcp/custom/checkMcpServers";
import { readMcpServersFile } from "./mcp/custom/readMcpServersFile";
import { saveMcpServersFile } from "./mcp/custom/saveMcpServersFile";
import { sessionMcpChoices } from "./mcp/sessionMcpChoices";
import { registerPushKeyIpc } from "./push/registerPushKeyIpc";
import { windowDialog } from "./dialogs/windowDialog";
import { afterFirstPaint } from "./lifecycle/afterFirstPaint";
import { startupTimings } from "./lifecycle/startupTimings";

type IpcContext = {
  ipc: HostIpc;
  sessions: SessionManager;
  control: ControlServer;
  windows: AppWindows;
  refreshMenus: () => void;
};

/** Register most renderer → main channels. Those on `ipc` also answer windows on other computers. */
export function registerIpc({
  ipc,
  sessions,
  control,
  windows,
  refreshMenus,
}: IpcContext): void {
  const getMainWindow = () => windows.own.current;
  ipc.handle("agents:available", () => availableAgents());
  ipc.handle("usage:agents", () => usageAgents());
  ipc.handle("usage:read", (_e, agent: AgentKind) => readAgentUsage(agent));
  ipc.handle("usage:consumeCodexReset", (_e, creditId: string) => consumeCodexResetCredit(creditId));
  ipc.handle("agentHealth:read", (_e, agent: AgentKind) => readAgentHealth(agent));
  ipc.handle("agentHealth:update", (_e, agent: AgentKind) =>
    updateAgentCli(agent, () => sessions.restartWarmAgents()));
  ipc.handle("sessionDraft:start", ({ view }, id: string, agent: AgentKind, cwd: string, mcpServersOff: string[]) =>
    sessions.newSessionDraft.start(id, agent, cwd, mcpServersOff, view),
  );
  ipc.handle("sessionDraft:select", (_e, id: string, category: ConfigMenuCategory, value: string) =>
    sessions.newSessionDraft.select(id, category, value),
  );
  ipc.handle("sessionDraft:discard", (_e, id: string) => sessions.newSessionDraft.discard(id));
  ipcMain.handle("edit:contextMenu", (event, opts: EditContextMenuOptions = {}) => {
    showEditContextMenu(BrowserWindow.fromWebContents(event.sender), opts,
      { snoozeTypes: sessions.getSettings().snoozeTypes, githubHosts: githubHosts.list() });
  });
  ipcMain.handle("image:contextMenu", (event, name: string) => {
    showImageContextMenu(BrowserWindow.fromWebContents(event.sender), name);
  });
  ipcMain.handle(
    "composer:contextMenu",
    (
      event,
      opts?: { canCut?: boolean; canCopy?: boolean; canSelectAll?: boolean },
    ) => {
      showComposerContextMenu(BrowserWindow.fromWebContents(event.sender), opts);
    },
  );
  ipcMain.on("prompt:completionListenerReady", ({ sender }) => {
    if (sender === getMainWindow()?.webContents) sessions.snoozes.startWatches();
  });
  ipcMain.on("startup:mark", ({ sender }, mark: unknown, at: unknown) => {
    if (sender !== getMainWindow()?.webContents) return;
    if (typeof at === "number") startupTimings.mark(mark, at);
    if (mark === "renderer.firstPaint") afterFirstPaint.note();
  });
  ipc.handle("sessions:list", ({ view }) => sessions.list(view));
  ipc.handle("sessions:create", ({ view }, input: CreateSessionInput) => sessions.createSession(input, { view }));
  ipc.handle("sessions:recentFolders", () => sessions.recentFolders());
  ipc.handle("sessions:fork", ({ view }, sessionId: string, eventId?: string) =>
    sessions.forkSession(sessionId, eventId, { view }));
  ipc.handle("sessions:continue", ({ view }, sessionId: string, agent: AgentKind) =>
    sessions.continueWith(sessionId, agent, { view }));
  ipc.handle("sessions:close", (_e, sessionId: string) => sessions.closeSession(sessionId));
  ipc.handle("sessions:rename", (_e, sessionId: string, title: string) => {
    sessions.renameSession(sessionId, title);
  });
  ipc.handle("sessions:setTags", (_e, sessionId: string, tags: string[]) => {
    sessions.setSessionTags(sessionId, tags);
  });
  ipc.handle("sessions:pin", (_e, sessionId: string) => {
    sessions.pinSession(sessionId);
  });
  ipc.handle("sessions:unpin", (_e, sessionId: string) => {
    sessions.unpinSession(sessionId);
  });
  ipc.handle("sessions:snooze", async (_e, sessionId: string, request: Record<string, unknown>) => {
    await addRequestedSnooze(sessions, sessionId, request);
  });
  ipc.handle("sessions:wakeSnoozeGroup", (_e, group: string) => sessions.snoozes.wakeGroup(group));
  ipc.handle("sessions:pullRequestUrls", (_e, sessionId: string) => sessions.pullRequests.list(sessionId));
  ipc.handle("sessions:addPullRequest", (_e, sessionId: string, url: unknown) =>
    sessions.pullRequests.add(sessionId, url));
  ipc.handle("sessions:removePullRequest", (_e, sessionId: string, url: unknown) =>
    sessions.pullRequests.remove(sessionId, url));
  ipc.handle("sessions:cancelSnooze", (_e, sessionId: string) => sessions.snoozes.cancel(sessionId));
  ipc.handle("sessions:cancelSnoozeToRecent", (_e, sessionId: string) => sessions.snoozes.cancelToRecent(sessionId));
  ipc.handle("sessions:setUnread", (_e, sessionId: string, unread: boolean) => {
    sessions.setSessionUnread(sessionId, unread);
  });
  ipcMain.handle("sessions:openFolder", (_e, sessionId: string) => openSessionFolder(requireSession(sessionId).id));
  ipc.handle("sessions:setActive", ({ view }, tabId: string) =>
    sessions.setActiveTab(tabId, view),
  );
  ipc.handle("sessions:navigateEvent", async (caller, sessionId: string, turnId: string, eventId: string) => {
    if (await sessions.openSession(sessionId, caller.view)) caller.send("navigate-event", { sessionId, turnId, eventId });
  });
  ipc.handle("sessions:prepareFindInSessions", () => {
    sessions.find.prepare();
  });
  ipc.handle("sessions:findInSessions", (caller, query: string, searchId: number) =>
    sessions.find.start(query, searchId, caller),
  );
  ipc.handle("sessions:stopFindInSessions", (caller) => {
    sessions.find.stop(caller);
  });
  ipc.handle("history:check", (_e, limits: HistoryLimits) => sessions.historyCleanup.check(limits));
  ipc.handle("composerDraft:read", (_e, sessionId: string) => sessions.composerDrafts.read(sessionId));
  ipc.handle("composerDraft:save", (_e, sessionId: string, text: string) =>
    sessions.composerDrafts.save(sessionId, text),
  );
  ipc.handle("bookmarks:read", (_e, sessionId: string) => sessions.bookmarks.read(sessionId));
  ipc.handle("bookmarks:set", (_e, sessionId: string, turnId: string, eventId: string, saved: boolean) =>
    sessions.bookmarks.set(sessionId, turnId, eventId, saved),
  );
  ipc.handle("session:prompt", async (_e, sessionId: string, text: string, draftRevision?: number) => {
    await submitComposerEntry(sessions, sessionId, { prompt: text }, draftRevision);
  });
  ipc.handle("session:configPickers", (_e, sessionId: string) => sessions.config.pickers(sessionId));
  ipc.handle("session:setConfigOption", (_e, sessionId: string, configId: string, value: string) =>
    sessions.config.setOption(sessionId, configId, value),
  );
  ipc.handle("session:shell", async (_e, sessionId: string, command: string, draftRevision?: number) => {
    await submitComposerEntry(sessions, sessionId, { command }, draftRevision);
  });
  ipc.handle("session:cancel", (_e, sessionId: string) => sessions.shell.stop(sessionId));
  ipc.handle("sessions:resumeInterrupted", () => sessions.resumeInterrupted());
  ipc.handle("session:answerQuestion", (_e, sessionId: string, requestId: string, reply: unknown) =>
    sessions.questions.answer(sessionId, requestId, reply));
  ipc.handle("session:answerPermission", (_e, sessionId: string, requestId: string, optionId: string) =>
    sessions.permissions.answer(sessionId, requestId, optionId));
  ipcMain.handle("fs:pickFolder", async (_e, startPath?: string) => {
    const defaultPath = await resolveFolderPickerStart(startPath);
    return windowDialog.pickOne(getMainWindow(), {
      properties: ["openDirectory", "createDirectory"],
      ...(defaultPath ? { defaultPath } : {}),
    });
  });
  ipc.handle("fs:confirmCreateFolder", (caller, path: string) =>
    confirmCreateFolder(caller, path),
  );
  ipcMain.on("settings:keybinding-recording", (event, recording: unknown) => {
    if (typeof recording === "boolean") setKeybindingRecording(event.sender, recording);
  });
  ipc.handle("settings:get", () => sessions.getSettings());
  ipcMain.handle("theme:get", () => themeSettingsStore.get());
  ipcMain.handle("theme:update", async (event, patch: Partial<ThemeSettings>) => {
    const theme = await themeSettingsStore.update(patch);
    windows.shareTheme(event.sender);
    return theme;
  });
  ipc.handle("settings:update", async ({ remote }, change: Partial<AppSettings>) => {
    const patch = remote ? withoutOwnSettings(change) : change;
    const next = await sessions.updateSettings(patch);
    // Keep command availability and the Word Wrap checkmark in sync with settings.
    if (patch.railMode !== undefined || patch.editorWordWrap !== undefined) refreshMenus();
    await control.apply(next);
    return next;
  });
  ipc.handle("github:hosts", () => githubHosts.list());
  ipc.handle("mcp:get", () => readMcpServersFile());
  ipc.handle("mcp:sessionChoices", () => sessionMcpChoices());
  ipc.handle("mcp:check", (_e, text: string) => checkMcpServers(text));
  ipc.handle("mcp:save", async (_e, text: string) => {
    await saveMcpServersFile(text);
    sessions.restartWarmAgents();
  });
  ipcMain.handle("remote:status", () => control.status());
  registerPushKeyIpc(getMainWindow);
  ipcMain.handle("control:rotateToken", async () => {
    await control.rotateToken();
    return control.status();
  });
  ipc.handle("images:savePaste", async (_e, sessionId: string | null, mimeType: string, bytes: Uint8Array) => {
    if (sessionId) requireSession(sessionId);
    return savePastedImage(bytes, mimeType);
  });
  ipcMain.handle("images:saveClipboard", async (_e, sessionId: string | null) => {
    if (sessionId) requireSession(sessionId);
    const png = await readClipboardPng();
    if (!png) return null;
    return savePastedImage(png, "image/png");
  });
  ipc.handle("transcript:get", (_e, sessionId: string) => sessions.getTranscript(sessionId));
  ipc.handle("subagent:transcript", (_e, sessionId: string, subagentId: string) =>
    sessions.getSubagentTranscript(sessionId, subagentId));

  function requireSession(sessionId: string) {
    const session = sessions.getSession(sessionId);
    if (!session) throw new Error("This agent session no longer exists.");
    return session;
  }
}
