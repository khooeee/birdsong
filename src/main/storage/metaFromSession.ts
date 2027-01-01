import type { ManagedSession } from "../sessions/ManagedSession";
import type { SessionMeta } from "./sessionMeta";

export function metaFromSession(session: ManagedSession): SessionMeta {
  return {
    title: session.title,
    agent: session.agent,
    cwd: session.cwd,
    sandbox: session.sandbox,
    workingFolders: session.workingFolders,
    agentSessionId: session.agentSessionId,
    usage: session.usage,
    modelConfig: session.modelConfig,
    planningMode: session.legacyAgentMode,
    mcpServersOff: session.mcpServersOff,
    cron: session.cron,
    autoTitle: session.autoTitle,
    resumeAt: session.resumeAt,
    resumePrompt: session.resumePrompt,
    snooze: session.snooze,
    interrupted: session.interrupted || undefined,
    unread: session.unread || undefined,
    tags: session.tags,
    handoffPending: session.handoffPending,
    pullRequestEdits: session.pullRequestEdits,
    workflowRun: session.workflowRun,
  };
}
