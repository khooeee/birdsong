import type { ManagedSession } from "../sessions/ManagedSession";
import type { SessionMeta } from "./sessionMeta";

export function metaFromSession(session: ManagedSession): SessionMeta {
  return {
    title: session.title,
    agent: session.agent,
    cwd: session.cwd,
    workingFolders: session.workingFolders,
    agentSessionId: session.agentSessionId,
    usage: session.usage,
    modelConfig: session.modelConfig,
    cron: session.cron,
    autoTitle: session.autoTitle,
    resumeAt: session.resumeAt,
    resumePrompt: session.resumePrompt,
    paused: session.paused || undefined,
    unread: session.unread || undefined,
  };
}
