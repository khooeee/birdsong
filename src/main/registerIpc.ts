import { BrowserWindow, ipcMain } from "electron";
import { CronsStore } from "./crons/CronsStore";
import { cronsPath } from "./storage/userDataPaths";
import { themeSettingsStore } from "./storage/themeSettingsStore";
import type { ThemeSettings } from "../shared/themeSettings";
import type { CronInput } from "../shared/cronInput";
import type { PullRequestSnooze } from "../shared/pullRequestSnooze";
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
import type { SessionManager } from "./sessions/SessionManager";
import { submitComposerEntry } from "./sessions/submitComposerEntry";
import type { ControlServer } from "./control/ControlServer";
import { setKeybindingRecording } from "./appMenu/installKeybindingDispatch";
import type { AppSettings } from "../shared/appSettings";
import type { AgentKind } from "../shared/agentKind";
import type { ConfigMenuCategory } from "../shared/configMenuCategory";
import type { CreateSessionInput } from "../shared/createSessionInput";
import type { EditContextMenuOptions } from "../shared/editContextMenuOptions";
import { checkMcpServers } from "./mcp/custom/checkMcpServers";
import { readMcpServersFile } from "./mcp/custom/readMcpServersFile";
import { saveMcpServersFile } from "./mcp/custom/saveMcpServersFile";
import { sessionMcpChoices } from "./mcp/sessionMcpChoices";
import { registerPushKeyIpc } from "./push/registerPushKeyIpc";
import { windowDialog } from "./dialogs/windowDialog";
import type { VoiceAgent } from "./voice/VoiceAgent";

type IpcContext = {
  sessions: SessionManager;
  control: ControlServer;
  voice: VoiceAgent;
  getMainWindow: () => BrowserWindow | null;
  refreshMenus: () => void;
  applyWindowTheme: () => void;
};

/** Register every renderer → main `ipcMain.handle` channel. */
export function registerIpc({
  sessions,
  control,
  voice,
  getMainWindow,
  refreshMenus,
  applyWindowTheme,
}: IpcContext): void {
  const crons = new CronsStore(cronsPath());
  ipcMain.handle("agents:available", () => availableAgents());
  ipcMain.handle("usage:agents", () => usageAgents());
  ipcMain.handle("usage:read", (_e, agent: AgentKind) => readAgentUsage(agent));
  ipcMain.handle("usage:consumeCodexReset", (_e, creditId: string) => consumeCodexResetCredit(creditId));
  ipcMain.handle("agentHealth:read", (_e, agent: AgentKind) => readAgentHealth(agent));
  ipcMain.handle("agentHealth:update", (_e, agent: AgentKind) =>
    updateAgentCli(agent, () => sessions.restartWarmAgents()));
  ipcMain.handle("sessionDraft:start", (_e, id: string, agent: AgentKind, cwd: string, mcpServersOff: string[]) =>
    sessions.newSessionDraft.start(id, agent, cwd, mcpServersOff),
  );
  ipcMain.handle("sessionDraft:select", (_e, id: string, category: ConfigMenuCategory, value: string) =>
    sessions.newSessionDraft.select(id, category, value),
  );
  ipcMain.handle("sessionDraft:discard", (_e, id: string) => sessions.newSessionDraft.discard(id));
  ipcMain.handle("edit:contextMenu", (event, opts?: EditContextMenuOptions) => {
    showEditContextMenu(BrowserWindow.fromWebContents(event.sender), opts);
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
  ipcMain.handle("sessions:list", () => sessions.list());
  ipcMain.handle("sessions:create", (_e, input: CreateSessionInput) => sessions.createSession(input));
  ipcMain.handle("sessions:recentFolders", () => sessions.recentFolders());
  ipcMain.handle("sessions:fork", (_e, sessionId: string, eventId?: string) => sessions.forkSession(sessionId, eventId));
  ipcMain.handle("sessions:continue", (_e, sessionId: string, agent: AgentKind) => sessions.continueWith(sessionId, agent));
  ipcMain.handle("sessions:close", (_e, sessionId: string) => sessions.closeSession(sessionId));
  ipcMain.handle("sessions:rename", (_e, sessionId: string, title: string) => {
    sessions.renameSession(sessionId, title);
  });
  ipcMain.handle("sessions:setTags", (_e, sessionId: string, tags: string[]) => {
    sessions.setSessionTags(sessionId, tags);
  });
  ipcMain.handle("sessions:pin", (_e, sessionId: string) => {
    sessions.pinSession(sessionId);
  });
  ipcMain.handle("sessions:unpin", (_e, sessionId: string) => {
    sessions.unpinSession(sessionId);
  });
  ipcMain.handle("sessions:snooze", (_e, sessionId: string, at: string, prompt?: unknown) =>
    sessions.snoozes.snooze(sessionId, at, undefined, prompt));
  ipcMain.handle("sessions:snoozeForPullRequest",
    (_e, sessionId: string, url: string, condition: PullRequestSnooze["condition"], prompt?: unknown, rememberUrl?: boolean) =>
      sessions.snoozes.snoozeForPullRequest(sessionId, url, condition, prompt, rememberUrl));
  ipcMain.handle("sessions:snoozeAfterSession", (_e, sessionId: string, afterSessionId: string, prompt?: unknown) =>
    sessions.snoozes.snoozeAfterSession(sessionId, afterSessionId, prompt));
  ipcMain.handle("sessions:pullRequestUrls", (_e, sessionId: string) => sessions.pullRequests.list(sessionId));
  ipcMain.handle("sessions:addPullRequest", (_e, sessionId: string, url: unknown) =>
    sessions.pullRequests.add(sessionId, url));
  ipcMain.handle("sessions:removePullRequest", (_e, sessionId: string, url: unknown) =>
    sessions.pullRequests.remove(sessionId, url));
  ipcMain.handle("sessions:cancelSnooze", (_e, sessionId: string, snoozeId: string) =>
    sessions.snoozes.cancel(sessionId, snoozeId));
  ipcMain.handle("sessions:cancelSnoozesToRecent", (_e, sessionId: string) => sessions.snoozes.cancelToRecent(sessionId));
  ipcMain.handle("sessions:setUnread", (_e, sessionId: string, unread: boolean) => {
    sessions.setSessionUnread(sessionId, unread);
  });
  ipcMain.handle("sessions:setActive", (_e, tabId: string) =>
    sessions.setActiveTab(tabId),
  );
  ipcMain.handle("sessions:navigateEvent", (_e, sessionId: string, turnId: string, eventId: string) =>
    sessions.navigateToEvent(sessionId, turnId, eventId),
  );
  ipcMain.handle("sessions:findInSessions", (_e, query: string, searchId: number) =>
    sessions.find.start(query, searchId),
  );
  ipcMain.handle("sessions:stopFindInSessions", () => {
    sessions.find.stop();
  });
  ipcMain.handle("composerDraft:read", (_e, sessionId: string) => sessions.composerDrafts.read(sessionId));
  ipcMain.handle("composerDraft:save", (_e, sessionId: string, text: string) =>
    sessions.composerDrafts.save(sessionId, text),
  );
  ipcMain.handle("bookmarks:read", (_e, sessionId: string) => sessions.bookmarks.read(sessionId));
  ipcMain.handle("bookmarks:set", (_e, sessionId: string, turnId: string, eventId: string, saved: boolean) =>
    sessions.bookmarks.set(sessionId, turnId, eventId, saved),
  );
  ipcMain.handle("session:prompt", async (_e, sessionId: string, text: string, draftRevision?: number) => {
    await submitComposerEntry(sessions, sessionId, { prompt: text }, draftRevision);
  });
  ipcMain.handle("session:setPlanningMode", (_e, sessionId: string, active: boolean) =>
    sessions.setPlanningMode(sessionId, active),
  );
  ipcMain.handle("session:buildPlan", (_e, sessionId: string, eventId: string) =>
    sessions.buildPlan(sessionId, eventId),
  );
  ipcMain.handle("session:configMenu", (event, sessionId: string, category: ConfigMenuCategory) =>
    sessions.showConfigMenu(BrowserWindow.fromWebContents(event.sender), sessionId, category),
  );
  ipcMain.handle("session:shell", async (_e, sessionId: string, command: string, draftRevision?: number) => {
    await submitComposerEntry(sessions, sessionId, { command }, draftRevision);
  });
  ipcMain.handle("session:cancel", (_e, sessionId: string) => sessions.shell.stop(sessionId));
  ipcMain.handle("sessions:resumeInterrupted", () => sessions.resumeInterrupted());
  ipcMain.handle("session:answerQuestion", (_e, sessionId: string, requestId: string, reply: unknown) =>
    sessions.questions.answer(sessionId, requestId, reply));
  ipcMain.handle("session:answerPermission", (_e, sessionId: string, requestId: string, optionId: string) =>
    sessions.permissions.answer(sessionId, requestId, optionId));
  ipcMain.handle("fs:pickFolder", async (_e, startPath?: string) => {
    const defaultPath = await resolveFolderPickerStart(startPath);
    return windowDialog.pickOne(getMainWindow(), {
      properties: ["openDirectory", "createDirectory"],
      ...(defaultPath ? { defaultPath } : {}),
    });
  });
  ipcMain.handle("fs:confirmCreateFolder", (event, path: string) =>
    confirmCreateFolder(BrowserWindow.fromWebContents(event.sender), path),
  );
  ipcMain.handle("crons:get", () => crons.read());
  ipcMain.handle("crons:save", (_e, entries: CronInput[], revision: string) => crons.save(entries, revision));
  ipcMain.on("settings:keybinding-recording", (event, recording: unknown) => {
    if (typeof recording === "boolean") setKeybindingRecording(event.sender, recording);
  });
  ipcMain.handle("settings:get", () => sessions.getSettings());
  ipcMain.handle("theme:get", () => themeSettingsStore.get());
  ipcMain.handle("theme:update", async (_event, patch: Partial<ThemeSettings>) => {
    const theme = await themeSettingsStore.update(patch);
    applyWindowTheme();
    return theme;
  });
  ipcMain.handle("settings:update", async (_e, patch: Partial<AppSettings>) => {
    const prev = sessions.getSettings();
    const next = await sessions.updateSettings(patch);
    // A live call (on this Mac or the phone) switches voice at once; everything else waits for the next connect.
    if (next.voiceName !== prev.voiceName) voice.voiceChanged();
    // Keep command availability and the Word Wrap checkmark in sync with settings.
    if (patch.railMode !== undefined || patch.editorWordWrap !== undefined) refreshMenus();
    await control.apply(next);
    return next;
  });
  ipcMain.handle("mcp:get", () => readMcpServersFile());
  ipcMain.handle("mcp:sessionChoices", () => sessionMcpChoices());
  ipcMain.handle("mcp:check", (_e, text: string) => checkMcpServers(text));
  ipcMain.handle("mcp:save", async (_e, text: string) => {
    await saveMcpServersFile(text);
    sessions.restartWarmAgents();
  });
  ipcMain.handle("remote:status", () => control.status());
  registerPushKeyIpc(getMainWindow);
  ipcMain.handle("control:rotateToken", async () => {
    await control.rotateToken();
    return control.status();
  });
  ipcMain.handle("images:savePaste", async (_e, sessionId: string | null, mimeType: string, bytes: Uint8Array) => {
    if (sessionId) requireSession(sessionId);
    return savePastedImage(bytes, mimeType);
  });
  ipcMain.handle("images:saveClipboard", async (_e, sessionId: string | null) => {
    if (sessionId) requireSession(sessionId);
    const png = await readClipboardPng();
    if (!png) return null;
    return savePastedImage(png, "image/png");
  });
  ipcMain.handle("transcript:get", (_e, sessionId: string) => sessions.getTranscript(sessionId));
  ipcMain.handle("subagent:transcript", (_e, sessionId: string, subagentId: string) =>
    sessions.getSubagentTranscript(sessionId, subagentId));

  function requireSession(sessionId: string) {
    const session = sessions.getSession(sessionId);
    if (!session) throw new Error("This agent session no longer exists.");
    return session;
  }
}
