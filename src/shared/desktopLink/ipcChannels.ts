/**
 * Every request a window can make, by who answers it when the window shows another computer:
 * - `host`: the other computer, since it is about its sessions, files or agents.
 * - `window`: this computer, the same way for all of its windows.
 * - `own`: nobody. It is about this computer's hardware, keys or dialogs, so a window on another computer hides it.
 *
 * `src/main/desktopClient/remoteWindowIpc.ts` answers a few of these itself instead.
 */
const channels = {
  host: [
    "agents:available", "agentHealth:read", "agentHealth:update",
    "backgroundTasks:clear", "backgroundTasks:output", "backgroundTasks:stop",
    "bookmarks:read", "bookmarks:set",
    "composerDraft:read", "composerDraft:save",
    "crons:get", "crons:run", "crons:save",
    "files:getExplorer", "files:list", "files:listAll", "files:menuPaths", "files:read", "files:rename",
    "files:resolve", "files:saveExplorer", "files:search", "files:stopSearch", "files:trash", "files:unwatch",
    "files:watch", "files:write",
    "folders:add", "folders:move", "folders:remove",
    "fs:confirmCreateFolder",
    "git:diff", "git:githubRepo", "git:patch",
    "github:hosts",
    "history:check",
    "home:checkChange", "home:open", "home:startFresh",
    "images:savePaste",
    "mcp:check", "mcp:get", "mcp:save", "mcp:sessionChoices",
    "session:answerPermission", "session:answerQuestion", "session:cancel", "session:configPickers",
    "session:prompt", "session:setConfigOption", "session:shell",
    "sessionDraft:discard", "sessionDraft:select", "sessionDraft:start",
    "sessions:addPullRequest", "sessions:cancelSnooze", "sessions:cancelSnoozeToRecent", "sessions:close",
    "sessions:continue", "sessions:create", "sessions:findInSessions", "sessions:fork", "sessions:list",
    "sessions:navigateEvent", "sessions:pin", "sessions:prepareFindInSessions", "sessions:pullRequestUrls",
    "sessions:recentFolders", "sessions:removePullRequest", "sessions:rename", "sessions:resumeInterrupted",
    "sessions:retrySandbox", "sessions:setActive", "sessions:setTags", "sessions:setUnread", "sessions:snooze",
    "sessions:stopFindInSessions", "sessions:unpin", "sessions:wakeSnoozeGroup",
    "settings:get", "settings:update",
    "subagent:transcript",
    "systemLoad:read",
    "transcript:get",
    "usage:agents", "usage:consumeCodexReset", "usage:read",
    "voice:keyInfo", "voice:preferences", "voice:preview", "voice:savePreferences", "voice:voices",
    "workflows:agentConfig", "workflows:get", "workflows:retry", "workflows:save", "workflows:skip",
    "workflows:start", "workflows:stop",
  ],
  window: [
    "composer:contextMenu", "edit:contextMenu", "files:confirmUnsaved", "files:contextMenu", "image:contextMenu",
    "images:saveClipboard",
    "computers:add", "computers:list", "computers:open", "computers:openOwn", "computers:remove", "computers:rename",
    "theme:get", "theme:update",
    "workflows:export", "workflows:import",
  ],
  own: [
    "sandbox:keyInfo", "sandbox:saveKeys",
    "apns:keyInfo", "apns:pickKey", "apns:removeKey", "fcm:keyInfo", "fcm:pickKey", "fcm:removeKey",
    "control:rotateToken", "remote:status",
    "cores3:forget", "cores3:pair", "cores3:status",
    "files:homeFilesReady", "files:pick", "files:pickSave", "fs:pickFolder", "sessions:openFolder",
    "hostLink:retry", "hostLink:status",
    "terminalCommand:install", "terminalCommand:read",
    "voice:mic", "voice:setKey", "voice:status", "voice:toggle",
  ],
} as const;

export type HostChannel = (typeof channels.host)[number];
export type IpcChannel = (typeof channels)[keyof typeof channels][number];

export const ipcChannels: {
  readonly host: readonly HostChannel[];
  readonly window: readonly IpcChannel[];
  readonly own: readonly IpcChannel[];
} = channels;
