import { addRequestedSnooze } from "../sessions/addRequestedSnooze";
import { savePastedImage } from "../images/savePastedImage";
import { availableAgents } from "../acp/availableAgents";
import { usageAgents } from "../usage/usageAgents";
import { readAgentUsage } from "../usage/readAgentUsage";
import { consumeCodexResetCredit } from "../usage/codex/consumeCodexResetCredit";
import { readAgentHealth } from "../agentHealth/readAgentHealth";
import { updateAgentCli } from "../agentHealth/updateAgentCli";
import { confirmCreateFolder } from "../files/confirmCreateFolder";
import type { HostIpc } from "./HostIpc";
import { githubHosts } from "../github/githubHosts";
import { withoutOwnSettings } from "../desktopHost/withoutOwnSettings";
import type { SessionManager } from "../sessions/SessionManager";
import { submitComposerEntry } from "../sessions/submitComposerEntry";
import { UnsentPromptError } from "../sessions/UnsentPromptError";
import type { ControlServer } from "../control/ControlServer";
import type { AppSettings } from "../../shared/appSettings";
import type { AgentKind } from "../../shared/agentKind";
import type { ConfigMenuCategory } from "../../shared/configMenuCategory";
import type { HistoryLimits } from "../../shared/historyLimits";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import { checkMcpServers } from "../mcp/custom/checkMcpServers";
import { readMcpServersFile } from "../mcp/custom/readMcpServersFile";
import { saveMcpServersFile } from "../mcp/custom/saveMcpServersFile";
import { sessionMcpChoices } from "../mcp/sessionMcpChoices";

type Context = {
  ipc: HostIpc;
  sessions: SessionManager;
  control: ControlServer;
  /** Settings were saved, by any window. */
  onSettings?: (patch: Partial<AppSettings>) => void;
};

/** The requests about sessions, agents and settings that any window can make, here or on another computer. */
export function registerHostIpc({ ipc, sessions, control, onSettings }: Context): void {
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
  ipc.handle("sessions:list", ({ view }) => sessions.list(view));
  ipc.handle("sessions:create", ({ view, remote }, input: CreateSessionInput) => {
    if (remote && input.sandboxRepo !== undefined) throw new Error("Create sandboxes on this computer’s own desktop.");
    return sessions.createSession(input, { view });
  });
  ipc.handle("sessions:recentFolders", () => sessions.recentFolders());
  ipc.handle("sessions:fork", ({ view }, sessionId: string, eventId?: string) =>
    sessions.forkSession(sessionId, eventId, { view }));
  ipc.handle("sessions:continue", ({ view }, sessionId: string, agent: AgentKind) =>
    sessions.continueWith(sessionId, agent, { view }));
  ipc.handle("sessions:close", (caller, sessionId: string) => sessions.closeSession(sessionId, (q) => caller.confirm(q)));
  ipc.handle("sessions:rename", (_e, sessionId: string, title: string) => {
    sessions.renameSession(sessionId, title);
  });
  ipc.handle("sessions:setTags", (_e, sessionId: string, tags: string[]) => {
    sessions.setSessionTags(sessionId, tags);
  });
  ipc.handle("sessions:pin", (_e, sessionId: string) => {
    sessions.pinSession(sessionId);
  });
  ipc.handle("sessions:unpin", (_e, sessionId: string, options?: { stopAgent?: boolean }) => {
    sessions.unpinSession(sessionId, options);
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
  ipc.handle("session:prompt", async (_e, sessionId: string, text: string, draftRevision?: number, messageId?: string) => {
    await submitComposerEntry(sessions, sessionId, { prompt: text, messageId }, draftRevision).catch((error) => {
      // The transcript shows the message and why it failed, so the window has nothing to restore.
      if (!(error instanceof UnsentPromptError)) throw error;
    });
  });
  ipc.handle("session:configPickers", (_e, sessionId: string) => sessions.config.pickers(sessionId));
  ipc.handle("session:setConfigOption", (_e, sessionId: string, configId: string, value: string) =>
    sessions.config.setOption(sessionId, configId, value),
  );
  ipc.handle("session:shell", async (_e, sessionId: string, command: string, draftRevision?: number) => {
    await submitComposerEntry(sessions, sessionId, { command }, draftRevision);
  });
  ipc.handle("session:cancel", (_e, sessionId: string) => sessions.shell.stop(sessionId));
  ipc.handle("sessions:retrySandbox", (_e, sessionId: string) => sessions.retrySandbox(sessionId));
  ipc.handle("sessions:resumeInterrupted", () => sessions.resumeInterrupted());
  ipc.handle("session:answerQuestion", (_e, sessionId: string, requestId: string, reply: unknown) =>
    sessions.questions.answer(sessionId, requestId, reply));
  ipc.handle("session:answerPermission", (_e, sessionId: string, requestId: string, optionId: string) =>
    sessions.permissions.answer(sessionId, requestId, optionId));
  ipc.handle("backgroundTasks:output", (_e, sessionId: string, taskId: string) =>
    sessions.backgroundTasks.output(sessionId, taskId));
  ipc.handle("backgroundTasks:stop", (_e, sessionId: string, taskId: string) =>
    sessions.backgroundTasks.stop(sessionId, taskId));
  ipc.handle("backgroundTasks:clear", (_e, sessionId: string, taskId?: string) =>
    sessions.backgroundTasks.clear(sessionId, taskId));
  ipc.handle("fs:confirmCreateFolder", (caller, path: string) =>
    confirmCreateFolder(caller, path),
  );
  ipc.handle("settings:get", () => sessions.getSettings());
  ipc.handle("settings:update", async ({ remote }, change: Partial<AppSettings>) => {
    const patch = remote ? withoutOwnSettings(change) : change;
    const next = await sessions.updateSettings(patch);
    onSettings?.(patch);
    await control.apply(next);
    return next;
  });
  ipc.handle("systemLoad:read", () => sessions.systemLoad.read());
  ipc.handle("github:hosts", () => githubHosts.list());
  ipc.handle("mcp:get", () => readMcpServersFile());
  ipc.handle("mcp:sessionChoices", () => sessionMcpChoices());
  ipc.handle("mcp:check", (_e, text: string) => checkMcpServers(text));
  ipc.handle("mcp:save", async (_e, text: string) => {
    await saveMcpServersFile(text);
    sessions.restartWarmAgents();
  });
  ipc.handle("images:savePaste", async (_e, sessionId: string | null, mimeType: string, bytes: Uint8Array) => {
    if (sessionId) requireSession(sessionId);
    return savePastedImage(bytes, mimeType);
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
