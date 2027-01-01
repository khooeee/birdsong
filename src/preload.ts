import { contextBridge, ipcRenderer } from "electron";
import type { BirdsongApi } from "./shared/birdsongApi";
import type { WindowEventName } from "./shared/windowEvents";
import { applyInitialTheme } from "./preload/applyInitialTheme";
import { computersApi } from "./preload/computersApi";
import { invoke } from "./preload/invoke";
import { subscribe } from "./preload/subscribe";

applyInitialTheme();
ipcRenderer.send("startup:mark", "preload.ready", performance.timeOrigin + performance.now());

const api: BirdsongApi = {
  ...computersApi,
  availableAgents: () => invoke("agents:available"),
  usageAgents: () => invoke("usage:agents"),
  readAgentUsage: (agent) => invoke("usage:read", agent),
  consumeCodexResetCredit: (creditId) => invoke("usage:consumeCodexReset", creditId),
  readAgentHealth: (agent) => invoke("agentHealth:read", agent),
  updateAgentCli: (agent) => invoke("agentHealth:update", agent),
  readSystemLoad: () => invoke("systemLoad:read"),
  startSessionDraft: (id, agent, cwd, mcpServersOff) =>
    invoke("sessionDraft:start", id, agent, cwd, mcpServersOff),
  selectSessionDraftConfig: (id, category, value) => invoke("sessionDraft:select", id, category, value),
  discardSessionDraft: (id) => invoke("sessionDraft:discard", id),
  onSessionDraftCommands: (cb) => subscribe("sessionDraft:commands", cb),
  createSession: (input) => invoke("sessions:create", input),
  recentFolders: () => invoke("sessions:recentFolders"),
  forkSession: (sessionId, eventId) =>
    invoke("sessions:fork", sessionId, eventId),
  continueSession: (sessionId, agent) => invoke("sessions:continue", sessionId, agent),
  closeSession: (sessionId) => invoke("sessions:close", sessionId),
  renameSession: (sessionId, title) =>
    invoke("sessions:rename", sessionId, title),
  setSessionTags: (sessionId, tags) => invoke("sessions:setTags", sessionId, tags),
  pinSession: (sessionId) => invoke("sessions:pin", sessionId),
  unpinSession: (sessionId, options) => invoke("sessions:unpin", sessionId, options),
  snoozeSession: (sessionId, request) => invoke("sessions:snooze", sessionId, request),
  wakeSnoozeGroup: (group) => invoke("sessions:wakeSnoozeGroup", group),
  sessionPullRequestUrls: (sessionId) => invoke("sessions:pullRequestUrls", sessionId),
  addSessionPullRequest: (sessionId, url) => invoke("sessions:addPullRequest", sessionId, url),
  removeSessionPullRequest: (sessionId, url) => invoke("sessions:removePullRequest", sessionId, url),
  cancelSnooze: (sessionId) => invoke("sessions:cancelSnooze", sessionId),
  cancelSnoozeToRecent: (sessionId) => invoke("sessions:cancelSnoozeToRecent", sessionId),
  setSessionUnread: (sessionId, unread) => invoke("sessions:setUnread", sessionId, unread),
  openSessionFolder: (sessionId) => invoke("sessions:openFolder", sessionId),
  setActiveTab: (tabId) => invoke("sessions:setActive", tabId),
  listSessions: () => invoke("sessions:list"),
  markStartup: (mark) => ipcRenderer.send("startup:mark", mark, performance.timeOrigin + performance.now()),
  readComposerDraft: (id) => invoke("composerDraft:read", id),
  saveComposerDraft: (id, text) => invoke("composerDraft:save", id, text),
  onComposerDraft: (cb) => subscribe("composerDraft:changed", cb),
  readSessionBookmarks: (id) => invoke("bookmarks:read", id),
  setSessionBookmark: (id, turnId, eventId, saved) => invoke("bookmarks:set", id, turnId, eventId, saved),
  onSessionBookmarks: (cb) => subscribe("bookmarks:changed", cb),
  sendPrompt: (sessionId, text, revision, messageId) =>
    invoke("session:prompt", sessionId, text, revision, messageId),
  runShell: (sessionId, command, revision) => invoke("session:shell", sessionId, command, revision),
  cancelPrompt: (sessionId) => invoke("session:cancel", sessionId),
  retrySandbox: (sessionId) => invoke("sessions:retrySandbox", sessionId),
  resumeInterrupted: () => invoke("sessions:resumeInterrupted"),
  answerPermission: (sessionId, requestId, optionId) =>
    invoke("session:answerPermission", sessionId, requestId, optionId),
  readBackgroundTask: (sessionId, taskId) => invoke("backgroundTasks:output", sessionId, taskId),
  stopBackgroundTask: (sessionId, taskId) => invoke("backgroundTasks:stop", sessionId, taskId),
  answerQuestion: (sessionId, requestId, reply) =>
    invoke("session:answerQuestion", sessionId, requestId, reply),
  pickFolder: (startPath) => invoke("fs:pickFolder", startPath),
  confirmCreateFolder: (path) => invoke("fs:confirmCreateFolder", path),
  getCrons: () => invoke("crons:get"),
  saveCrons: (crons, revision) => invoke("crons:save", crons, revision),
  runCron: (cron) => invoke("crons:run", cron),
  getWorkflows: () => invoke("workflows:get"),
  workflowAgentConfig: (agent, modelValue) => invoke("workflows:agentConfig", agent, modelValue),
  saveWorkflows: (workflows, revision) => invoke("workflows:save", workflows, revision),
  importWorkflow: () => invoke("workflows:import"),
  exportWorkflow: (workflow) => invoke("workflows:export", workflow),
  startWorkflow: (sessionId, name, input) => invoke("workflows:start", sessionId, name, input),
  skipWorkflowStep: (sessionId) => invoke("workflows:skip", sessionId),
  retryWorkflowStep: (sessionId) => invoke("workflows:retry", sessionId),
  stopWorkflow: (sessionId) => invoke("workflows:stop", sessionId),
  getSettings: () => invoke("settings:get"),
  onSettingsChanged: (cb) => subscribe("settings:changed", cb),
  setKeybindingRecording: (recording) => ipcRenderer.send("settings:keybinding-recording", recording),
  updateSettings: (patch) => invoke("settings:update", patch),
  getThemeSettings: () => invoke("theme:get"),
  updateThemeSettings: (patch) => invoke("theme:update", patch),
  onThemeChanged: (cb) => subscribe("theme:changed", cb),
  getMcpServers: () => invoke("mcp:get"),
  getSessionMcpChoices: () => invoke("mcp:sessionChoices"),
  checkMcpServers: (text) => invoke("mcp:check", text),
  saveMcpServers: (text) => invoke("mcp:save", text),
  getRemoteStatus: () => invoke("remote:status"),
  getApnsKeyInfo: () => invoke("apns:keyInfo"),
  pickApnsKey: () => invoke("apns:pickKey"),
  removeApnsKey: () => invoke("apns:removeKey"),
  getFcmKeyInfo: () => invoke("fcm:keyInfo"),
  pickFcmKey: () => invoke("fcm:pickKey"),
  removeFcmKey: () => invoke("fcm:removeKey"),
  rotateControlToken: () => invoke("control:rotateToken"),
  cores3Event: (event) => ipcRenderer.send("cores3:event", event),
  onCores3Command: (cb) => subscribe("cores3:command", cb),
  getCores3Status: () => invoke("cores3:status"),
  onCores3Status: (cb) => subscribe("cores3:status", cb),
  pairCores3: () => invoke("cores3:pair"),
  forgetCores3: () => invoke("cores3:forget"),
  savePastedImage: (sessionId, image) =>
    invoke("images:savePaste", sessionId, image.mimeType, image.bytes),
  saveClipboardImage: (sessionId) => invoke("images:saveClipboard", sessionId),
  showEditContextMenu: (opts) => invoke("edit:contextMenu", opts),
  showComposerContextMenu: (opts) => invoke("composer:contextMenu", opts),
  showImageContextMenu: (name) => invoke("image:contextMenu", name),
  getConfigPickers: (sessionId) => invoke("session:configPickers", sessionId),
  setConfigOption: (sessionId, configId, value) =>
    invoke("session:setConfigOption", sessionId, configId, value),
  addWorkingFolder: (sessionId, path) => invoke("folders:add", sessionId, path),
  removeWorkingFolder: (sessionId, folderId) => invoke("folders:remove", sessionId, folderId),
  moveWorkingFolder: (sessionId, folderId, beforeId) => invoke("folders:move", sessionId, folderId, beforeId),
  resolveSessionPath: (sessionId, path) => invoke("files:resolve", sessionId, path),
  listSessionDir: (sessionId, relPath) => invoke("files:list", sessionId, relPath),
  listSessionFiles: (sessionId) => invoke("files:listAll", sessionId),
  findInFiles: (sessionId, query, matchCase) => invoke("files:search", sessionId, query, matchCase),
  stopFindInFiles: () => invoke("files:stopSearch"),
  getGithubRepoUrl: (sessionId) => invoke("git:githubRepo", sessionId),
  getGitDiff: (sessionId, scope) => invoke("git:diff", sessionId, scope),
  getGitPatch: (sessionId, root, path, oldPath, scope, fullContext) =>
    invoke("git:patch", sessionId, root, path, oldPath, scope, fullContext),
  pickSessionFile: (sessionId) => invoke("files:pick", sessionId),
  onSessionFiles: (cb) => subscribe("files:openInSession", cb),
  openFilesReady: () => invoke("files:openFilesReady"),
  getTerminalCommands: () => invoke("terminalCommand:read"),
  installTerminalCommands: () => invoke("terminalCommand:install"),
  readSessionFile: (sessionId, relPath) => invoke("files:read", sessionId, relPath),
  writeSessionFile: (sessionId, relPath, text, baseMtimeMs) =>
    invoke("files:write", sessionId, relPath, text, baseMtimeMs),
  showFileContextMenu: (sessionId, relPath, canAdd) => invoke("files:contextMenu", sessionId, relPath, canAdd),
  renameSessionFile: (sessionId, relPath, name) => invoke("files:rename", sessionId, relPath, name),
  trashSessionFile: (sessionId, relPath, unsaved) => invoke("files:trash", sessionId, relPath, unsaved),
  pickSaveFile: (sessionId, suggested) => invoke("files:pickSave", sessionId, suggested),
  confirmUnsavedChanges: (names) => invoke("files:confirmUnsaved", names),
  watchSessionFiles: (sessionId) => invoke("files:watch", sessionId),
  unwatchSessionFiles: (sessionId) => invoke("files:unwatch", sessionId),
  onSessionFilesChanged: (cb) => subscribe("files:changed", cb),
  getExplorerState: (sessionId) => invoke("files:getExplorer", sessionId),
  saveExplorerState: (sessionId, state) => invoke("files:saveExplorer", sessionId, state),
  onPrepareQuit: (cb) => subscribe("app:prepareQuit", cb),
  quitReady: (requestId, ok) => ipcRenderer.send("app:quitReady", requestId, ok),
  getTranscript: (sessionId) => invoke("transcript:get", sessionId),
  getSubagentTranscript: (sessionId, subagentId) =>
    invoke("subagent:transcript", sessionId, subagentId),
  checkHistory: (limits) => invoke("history:check", limits),
  prepareFindInSessions: () => invoke("sessions:prepareFindInSessions"),
  findInSessions: (query, searchId) =>
    invoke("sessions:findInSessions", query, searchId),
  stopFindInSessions: () => invoke("sessions:stopFindInSessions"),
  navigateToEvent: (sessionId, turnId, eventId) =>
    invoke("sessions:navigateEvent", sessionId, turnId, eventId),
  onSessionsChanged: (cb) => subscribe("sessions:changed", cb),
  onSessionRemoved: (cb) => subscribe("session:removed", cb),
  onTranscript: (cb) => subscribe("transcript", cb),
  onSubagentTurn: (cb) => subscribe("subagent:turn", cb),
  onTranscriptReset: (cb) => subscribe("transcript:reset", cb),
  onPromptComplete: (cb) => {
    const unsubscribe = subscribe("prompt:complete", cb);
    ipcRenderer.send("prompt:completionListenerReady");
    return unsubscribe;
  },
  toggleVoice: (sessionId) => invoke("voice:toggle", sessionId),
  setVoiceMicPaused: (sessionId, paused) => invoke("voice:mic", sessionId, paused),
  getVoiceStatus: () => invoke("voice:status"),
  getVoicePreferences: () => invoke("voice:preferences"),
  saveVoicePreferences: (preferences) => invoke("voice:savePreferences", preferences),
  getSandboxKeyInfo: () => invoke("agent37:info"),
  saveSandboxKeys: (patch) => invoke("agent37:save", patch),
  getVoiceKeyInfo: () => invoke("voice:keyInfo"),
  setVoiceKey: (key) => invoke("voice:setKey", key),
  listVoices: (refresh) => invoke("voice:voices", refresh),
  getVoicePreview: (voiceId) => invoke("voice:preview", voiceId),
  voiceConnection: (event) => ipcRenderer.send("voice:connection", event),
  voiceDirectAudio: (pcm) => ipcRenderer.send("voice:direct:audio", pcm),
  onVoiceCommand: (cb) => subscribe("voice:command", cb),
  onVoiceStatus: (cb) => subscribe("voice:status", cb),
  onVoiceDirectPlay: (cb) => subscribe("voice:direct:play", cb),
  onNavigateToEvent: (cb) => subscribe("navigate-event", cb),
  onFindProgress: (cb) => subscribe("find:progress", cb),
  onFindChunk: (cb) => subscribe("find:chunk", cb),
  onFindDone: (cb) => subscribe("find:done", cb),
};

contextBridge.exposeInMainWorld("birdsong", api);

/** Menu IPC channel → window event the renderer listens for (payload, if any, becomes `detail`). */
const MENU_EVENTS: Record<string, WindowEventName> = {
  "find:open": "birdsong:find",
  "find:open-scoped": "birdsong:find-scoped",
  "turn:details": "birdsong:turn-details",
  "snooze:link": "birdsong:snooze-link",
  "find-sessions:open": "birdsong:find-sessions",
  "settings:open": "birdsong:open-settings",
  "explorer:toggle": "birdsong:toggle-explorer",
  "editor:toggle-word-wrap": "birdsong:toggle-word-wrap",
  "menu:command": "birdsong:menu-command",
};

for (const [channel, eventName] of Object.entries(MENU_EVENTS)) {
  ipcRenderer.on(channel, (_event, detail?: unknown) => {
    window.dispatchEvent(new CustomEvent(eventName, { detail }));
  });
}
