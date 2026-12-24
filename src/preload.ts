import { contextBridge, ipcRenderer } from "electron";
import type { BirdsongApi } from "./shared/birdsongApi";
import type { BirdsongEvents } from "./shared/birdsongEvents";
import type { WindowEventName } from "./shared/windowEvents";
import { applyInitialTheme } from "./preload/applyInitialTheme";

applyInitialTheme();
ipcRenderer.send("startup:mark", "preload.ready", performance.timeOrigin + performance.now());

function subscribe<K extends keyof BirdsongEvents>(channel: K, cb: (payload: BirdsongEvents[K]) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, payload: BirdsongEvents[K]) => cb(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const api: BirdsongApi = {
  availableAgents: () => ipcRenderer.invoke("agents:available"),
  usageAgents: () => ipcRenderer.invoke("usage:agents"),
  readAgentUsage: (agent) => ipcRenderer.invoke("usage:read", agent),
  consumeCodexResetCredit: (creditId) => ipcRenderer.invoke("usage:consumeCodexReset", creditId),
  readAgentHealth: (agent) => ipcRenderer.invoke("agentHealth:read", agent),
  updateAgentCli: (agent) => ipcRenderer.invoke("agentHealth:update", agent),
  startSessionDraft: (id, agent, cwd, mcpServersOff) =>
    ipcRenderer.invoke("sessionDraft:start", id, agent, cwd, mcpServersOff),
  selectSessionDraftConfig: (id, category, value) => ipcRenderer.invoke("sessionDraft:select", id, category, value),
  discardSessionDraft: (id) => ipcRenderer.invoke("sessionDraft:discard", id),
  onSessionDraftCommands: (cb) => subscribe("sessionDraft:commands", cb),
  createSession: (input) => ipcRenderer.invoke("sessions:create", input),
  recentFolders: () => ipcRenderer.invoke("sessions:recentFolders"),
  forkSession: (sessionId, eventId) =>
    ipcRenderer.invoke("sessions:fork", sessionId, eventId),
  continueSession: (sessionId, agent) => ipcRenderer.invoke("sessions:continue", sessionId, agent),
  closeSession: (sessionId) => ipcRenderer.invoke("sessions:close", sessionId),
  renameSession: (sessionId, title) =>
    ipcRenderer.invoke("sessions:rename", sessionId, title),
  setSessionTags: (sessionId, tags) => ipcRenderer.invoke("sessions:setTags", sessionId, tags),
  pinSession: (sessionId) => ipcRenderer.invoke("sessions:pin", sessionId),
  unpinSession: (sessionId) => ipcRenderer.invoke("sessions:unpin", sessionId),
  snoozeSession: (sessionId, request) => ipcRenderer.invoke("sessions:snooze", sessionId, request),
  wakeSnoozeGroup: (group) => ipcRenderer.invoke("sessions:wakeSnoozeGroup", group),
  sessionPullRequestUrls: (sessionId) => ipcRenderer.invoke("sessions:pullRequestUrls", sessionId),
  addSessionPullRequest: (sessionId, url) => ipcRenderer.invoke("sessions:addPullRequest", sessionId, url),
  removeSessionPullRequest: (sessionId, url) => ipcRenderer.invoke("sessions:removePullRequest", sessionId, url),
  cancelSnooze: (sessionId) => ipcRenderer.invoke("sessions:cancelSnooze", sessionId),
  cancelSnoozeToRecent: (sessionId) => ipcRenderer.invoke("sessions:cancelSnoozeToRecent", sessionId),
  setSessionUnread: (sessionId, unread) => ipcRenderer.invoke("sessions:setUnread", sessionId, unread),
  openSessionFolder: (sessionId) => ipcRenderer.invoke("sessions:openFolder", sessionId),
  setActiveTab: (tabId) => ipcRenderer.invoke("sessions:setActive", tabId),
  openHome: () => ipcRenderer.invoke("home:open"),
  startFreshHome: () => ipcRenderer.invoke("home:startFresh"),
  checkHomeChange: (cwd, agent) => ipcRenderer.invoke("home:checkChange", cwd, agent),
  listSessions: () => ipcRenderer.invoke("sessions:list"),
  markStartup: (mark) => ipcRenderer.send("startup:mark", mark, performance.timeOrigin + performance.now()),
  readComposerDraft: (id) => ipcRenderer.invoke("composerDraft:read", id),
  saveComposerDraft: (id, text) => ipcRenderer.invoke("composerDraft:save", id, text),
  onComposerDraft: (cb) => subscribe("composerDraft:changed", cb),
  readSessionBookmarks: (id) => ipcRenderer.invoke("bookmarks:read", id),
  setSessionBookmark: (id, turnId, eventId, saved) => ipcRenderer.invoke("bookmarks:set", id, turnId, eventId, saved),
  onSessionBookmarks: (cb) => subscribe("bookmarks:changed", cb),
  sendPrompt: (sessionId, text, revision) =>
    ipcRenderer.invoke("session:prompt", sessionId, text, revision),
  runShell: (sessionId, command, revision) => ipcRenderer.invoke("session:shell", sessionId, command, revision),
  cancelPrompt: (sessionId) => ipcRenderer.invoke("session:cancel", sessionId),
  resumeInterrupted: () => ipcRenderer.invoke("sessions:resumeInterrupted"),
  answerPermission: (sessionId, requestId, optionId) =>
    ipcRenderer.invoke("session:answerPermission", sessionId, requestId, optionId),
  answerQuestion: (sessionId, requestId, reply) =>
    ipcRenderer.invoke("session:answerQuestion", sessionId, requestId, reply),
  pickFolder: (startPath) => ipcRenderer.invoke("fs:pickFolder", startPath),
  confirmCreateFolder: (path) => ipcRenderer.invoke("fs:confirmCreateFolder", path),
  getCrons: () => ipcRenderer.invoke("crons:get"),
  saveCrons: (crons, revision) => ipcRenderer.invoke("crons:save", crons, revision),
  runCron: (cron) => ipcRenderer.invoke("crons:run", cron),
  getWorkflows: () => ipcRenderer.invoke("workflows:get"),
  workflowAgentConfig: (agent, modelValue) => ipcRenderer.invoke("workflows:agentConfig", agent, modelValue),
  saveWorkflows: (workflows, revision) => ipcRenderer.invoke("workflows:save", workflows, revision),
  importWorkflow: () => ipcRenderer.invoke("workflows:import"),
  exportWorkflow: (workflow) => ipcRenderer.invoke("workflows:export", workflow),
  startWorkflow: (sessionId, name, input) => ipcRenderer.invoke("workflows:start", sessionId, name, input),
  skipWorkflowStep: (sessionId) => ipcRenderer.invoke("workflows:skip", sessionId),
  retryWorkflowStep: (sessionId) => ipcRenderer.invoke("workflows:retry", sessionId),
  stopWorkflow: (sessionId) => ipcRenderer.invoke("workflows:stop", sessionId),
  getSettings: () => ipcRenderer.invoke("settings:get"),
  setKeybindingRecording: (recording) => ipcRenderer.send("settings:keybinding-recording", recording),
  updateSettings: (patch) => ipcRenderer.invoke("settings:update", patch),
  getThemeSettings: () => ipcRenderer.invoke("theme:get"),
  updateThemeSettings: (patch) => ipcRenderer.invoke("theme:update", patch),
  getMcpServers: () => ipcRenderer.invoke("mcp:get"),
  getSessionMcpChoices: () => ipcRenderer.invoke("mcp:sessionChoices"),
  checkMcpServers: (text) => ipcRenderer.invoke("mcp:check", text),
  saveMcpServers: (text) => ipcRenderer.invoke("mcp:save", text),
  getRemoteStatus: () => ipcRenderer.invoke("remote:status"),
  getApnsKeyInfo: () => ipcRenderer.invoke("apns:keyInfo"),
  pickApnsKey: () => ipcRenderer.invoke("apns:pickKey"),
  removeApnsKey: () => ipcRenderer.invoke("apns:removeKey"),
  getFcmKeyInfo: () => ipcRenderer.invoke("fcm:keyInfo"),
  pickFcmKey: () => ipcRenderer.invoke("fcm:pickKey"),
  removeFcmKey: () => ipcRenderer.invoke("fcm:removeKey"),
  rotateControlToken: () => ipcRenderer.invoke("control:rotateToken"),
  cores3Event: (event) => ipcRenderer.send("cores3:event", event),
  onCores3Command: (cb) => subscribe("cores3:command", cb),
  getCores3Status: () => ipcRenderer.invoke("cores3:status"),
  onCores3Status: (cb) => subscribe("cores3:status", cb),
  pairCores3: () => ipcRenderer.invoke("cores3:pair"),
  forgetCores3: () => ipcRenderer.invoke("cores3:forget"),
  savePastedImage: (sessionId, image) =>
    ipcRenderer.invoke("images:savePaste", sessionId, image.mimeType, image.bytes),
  saveClipboardImage: (sessionId) => ipcRenderer.invoke("images:saveClipboard", sessionId),
  showEditContextMenu: (opts) => ipcRenderer.invoke("edit:contextMenu", opts),
  showComposerContextMenu: (opts) => ipcRenderer.invoke("composer:contextMenu", opts),
  showImageContextMenu: (name) => ipcRenderer.invoke("image:contextMenu", name),
  getConfigPickers: (sessionId) => ipcRenderer.invoke("session:configPickers", sessionId),
  setConfigOption: (sessionId, configId, value) =>
    ipcRenderer.invoke("session:setConfigOption", sessionId, configId, value),
  addWorkingFolder: (sessionId, path) => ipcRenderer.invoke("folders:add", sessionId, path),
  removeWorkingFolder: (sessionId, folderId) => ipcRenderer.invoke("folders:remove", sessionId, folderId),
  moveWorkingFolder: (sessionId, folderId, beforeId) => ipcRenderer.invoke("folders:move", sessionId, folderId, beforeId),
  resolveSessionPath: (sessionId, path) => ipcRenderer.invoke("files:resolve", sessionId, path),
  listSessionDir: (sessionId, relPath) => ipcRenderer.invoke("files:list", sessionId, relPath),
  listSessionFiles: (sessionId) => ipcRenderer.invoke("files:listAll", sessionId),
  findInFiles: (sessionId, query, matchCase) => ipcRenderer.invoke("files:search", sessionId, query, matchCase),
  stopFindInFiles: () => ipcRenderer.invoke("files:stopSearch"),
  getGithubRepoUrl: (sessionId) => ipcRenderer.invoke("git:githubRepo", sessionId),
  getGitDiff: (sessionId, scope) => ipcRenderer.invoke("git:diff", sessionId, scope),
  getGitPatch: (sessionId, root, path, oldPath, scope, fullContext) =>
    ipcRenderer.invoke("git:patch", sessionId, root, path, oldPath, scope, fullContext),
  pickSessionFile: (sessionId) => ipcRenderer.invoke("files:pick", sessionId),
  onHomeFiles: (cb) => subscribe("files:openInHome", cb),
  homeFilesReady: () => ipcRenderer.invoke("files:homeFilesReady"),
  getTerminalCommands: () => ipcRenderer.invoke("terminalCommand:read"),
  installTerminalCommands: () => ipcRenderer.invoke("terminalCommand:install"),
  readSessionFile: (sessionId, relPath) => ipcRenderer.invoke("files:read", sessionId, relPath),
  writeSessionFile: (sessionId, relPath, text, baseMtimeMs) =>
    ipcRenderer.invoke("files:write", sessionId, relPath, text, baseMtimeMs),
  showFileContextMenu: (sessionId, relPath) => ipcRenderer.invoke("files:contextMenu", sessionId, relPath),
  renameSessionFile: (sessionId, relPath, name) => ipcRenderer.invoke("files:rename", sessionId, relPath, name),
  trashSessionFile: (sessionId, relPath, unsaved) => ipcRenderer.invoke("files:trash", sessionId, relPath, unsaved),
  pickSaveFile: (sessionId, suggested) => ipcRenderer.invoke("files:pickSave", sessionId, suggested),
  confirmUnsavedChanges: (names) => ipcRenderer.invoke("files:confirmUnsaved", names),
  watchSessionFiles: (sessionId) => ipcRenderer.invoke("files:watch", sessionId),
  unwatchSessionFiles: (sessionId) => ipcRenderer.invoke("files:unwatch", sessionId),
  onSessionFilesChanged: (cb) => subscribe("files:changed", cb),
  getExplorerState: (sessionId) => ipcRenderer.invoke("files:getExplorer", sessionId),
  saveExplorerState: (sessionId, state) => ipcRenderer.invoke("files:saveExplorer", sessionId, state),
  onPrepareQuit: (cb) => subscribe("app:prepareQuit", cb),
  quitReady: (requestId, ok) => ipcRenderer.send("app:quitReady", requestId, ok),
  getTranscript: (sessionId) => ipcRenderer.invoke("transcript:get", sessionId),
  getSubagentTranscript: (sessionId, subagentId) =>
    ipcRenderer.invoke("subagent:transcript", sessionId, subagentId),
  checkHistory: (limits) => ipcRenderer.invoke("history:check", limits),
  prepareFindInSessions: () => ipcRenderer.invoke("sessions:prepareFindInSessions"),
  findInSessions: (query, searchId) =>
    ipcRenderer.invoke("sessions:findInSessions", query, searchId),
  stopFindInSessions: () => ipcRenderer.invoke("sessions:stopFindInSessions"),
  navigateToEvent: (sessionId, turnId, eventId) =>
    ipcRenderer.invoke("sessions:navigateEvent", sessionId, turnId, eventId),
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
  toggleVoice: (sessionId) => ipcRenderer.invoke("voice:toggle", sessionId),
  setVoiceMicPaused: (sessionId, paused) => ipcRenderer.invoke("voice:mic", sessionId, paused),
  getVoiceStatus: () => ipcRenderer.invoke("voice:status"),
  getVoicePreferences: () => ipcRenderer.invoke("voice:preferences"),
  saveVoicePreferences: (preferences) => ipcRenderer.invoke("voice:savePreferences", preferences),
  getVoiceKeyInfo: () => ipcRenderer.invoke("voice:keyInfo"),
  setVoiceKey: (key) => ipcRenderer.invoke("voice:setKey", key),
  listVoices: (refresh) => ipcRenderer.invoke("voice:voices", refresh),
  getVoicePreview: (voiceId) => ipcRenderer.invoke("voice:preview", voiceId),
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
