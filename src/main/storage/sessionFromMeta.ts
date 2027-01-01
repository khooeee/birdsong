import type { ManagedSession } from "../sessions/ManagedSession";
import type { SessionMeta } from "./sessionMeta";

export function sessionFromMeta(id: string, meta: SessionMeta | null): ManagedSession {
  return {
    id,
    title: meta?.title || id,
    agent: meta?.agent ?? "claude",
    cwd: meta?.cwd ?? "",
    sandbox: meta?.sandbox,
    workingFolders: meta?.workingFolders ?? [],
    agentSessionId: meta?.agentSessionId ?? null,
    status: "idle",
    error: null,
    createdAt: Date.now(),
    usage: meta?.usage,
    modelConfig: meta?.modelConfig,
    legacyAgentMode: meta?.planningMode,
    mcpServersOff: meta?.mcpServersOff,
    cron: meta?.cron,
    autoTitle: meta?.autoTitle,
    resumeAt: meta?.resumeAt,
    resumePrompt: meta?.resumePrompt,
    snooze: meta?.snooze,
    interrupted: meta?.interrupted,
    unread: meta?.unread,
    tags: meta?.tags,
    handoffPending: meta?.handoffPending,
    pullRequestEdits: meta?.pullRequestEdits,
    workflowRun: meta?.workflowRun,
  };
}
