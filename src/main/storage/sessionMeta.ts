import { loadWorkingFolders } from "../workingFolders/loadWorkingFolders";
import * as fs from "node:fs/promises";
import { isAgentKind } from "../../shared/agentKind";
import { readNameList } from "../../shared/readNameList";
import type { SessionModelConfig, SessionUsage } from "../../shared/session";
import type { ManagedSession } from "../sessions/ManagedSession";
import { metaFromSession } from "./metaFromSession";
import { isMissingFile } from "./isMissingFile";
import { KeyedQueue } from "./KeyedQueue";
import { readPullRequestEdits } from "./readPullRequestEdits";
import { readSessionSnooze } from "./readSessionSnooze";
import { sessionMetaPath } from "./userDataPaths";
import { writeFileAtomic } from "./writeFileAtomic";
import { readWorkflowRun } from "../workflows/readWorkflowRun";

/** The fields of a session saved in its folder's meta file. */
export type SessionMeta = Pick<
  ManagedSession,
  | "title"
  | "agent"
  | "cwd"
  | "sandbox"
  | "workingFolders"
  | "agentSessionId"
  | "usage"
  | "modelConfig"
  | "mcpServersOff"
  | "cron"
  | "autoTitle"
  | "resumeAt"
  | "resumePrompt"
  | "snooze"
  | "interrupted"
  | "unread"
  | "tags"
  | "handoffPending"
  | "pullRequestEdits"
  | "workflowRun"
> & { planningMode?: ManagedSession["legacyAgentMode"] };

function readUsage(value: unknown): SessionUsage | undefined {
  if (!value || typeof value !== "object") return undefined;
  const used = (value as SessionUsage).used;
  const size = (value as SessionUsage).size;
  if (!Number.isFinite(used) || !Number.isFinite(size)) return undefined;
  const cost = (value as SessionUsage).cost;
  return {
    used,
    size,
    cost:
      cost && Number.isFinite(cost.amount) && typeof cost.currency === "string"
        ? { amount: cost.amount, currency: cost.currency }
        : undefined,
  };
}

function readModelConfig(value: unknown): SessionModelConfig | undefined {
  if (!value || typeof value !== "object") return undefined;
  const { model, effort, speed, modelValue, effortValue, speedValue, faster } = value as SessionModelConfig;
  return {
    model: typeof model === "string" ? model : undefined,
    effort: typeof effort === "string" ? effort : undefined,
    speed: typeof speed === "string" ? speed : undefined,
    modelValue: typeof modelValue === "string" ? modelValue : undefined,
    effortValue: typeof effortValue === "string" ? effortValue : undefined,
    speedValue: typeof speedValue === "string" ? speedValue : undefined,
    faster: faster === true || undefined,
  };
}

export async function loadSessionMeta(sessionId: string): Promise<SessionMeta | null> {
  try {
    const raw = await fs.readFile(sessionMetaPath(sessionId), "utf8");
    if (!raw.trim()) return null;
    const parsed = JSON.parse(raw) as SessionMeta;
    // A session of an agent Birdsong no longer runs (e.g. Prime Agent) cannot reopen.
    if (!isAgentKind(parsed.agent)) return null;
    return {
      title: parsed.title,
      agent: parsed.agent,
      cwd: parsed.cwd,
      sandbox: parsed.sandbox,
      workingFolders: loadWorkingFolders(parsed.workingFolders),
      agentSessionId: parsed.agentSessionId ?? null,
      usage: readUsage(parsed.usage),
      modelConfig: readModelConfig(parsed.modelConfig),
      planningMode: typeof parsed.planningMode?.configId === "string" &&
        typeof parsed.planningMode.previousValue === "string" ? parsed.planningMode : undefined,
      mcpServersOff: readNameList(parsed.mcpServersOff),
      cron: parsed.cron === true || undefined,
      autoTitle: parsed.autoTitle === true || undefined,
      resumeAt: Number.isFinite(parsed.resumeAt) ? parsed.resumeAt : undefined,
      resumePrompt: Number.isFinite(parsed.resumeAt) && typeof parsed.resumePrompt === "string"
        ? parsed.resumePrompt
        : undefined,
      snooze: readSessionSnooze(parsed.snooze),
      interrupted: parsed.interrupted === true || undefined,
      unread: parsed.unread === true || undefined,
      tags: readNameList(parsed.tags),
      handoffPending: parsed.handoffPending === true || undefined,
      pullRequestEdits: readPullRequestEdits(parsed.pullRequestEdits),
      workflowRun: readWorkflowRun(parsed.workflowRun),
    };
  } catch (err) {
    if (isMissingFile(err)) return null;
    throw err;
  }
}

const saves = new KeyedQueue();

export function saveSessionMeta(
  session: ManagedSession,
  editPullRequests?: (current: SessionMeta["pullRequestEdits"]) => SessionMeta["pullRequestEdits"],
): Promise<void> {
  const { id } = session;
  // Compute and publish the edit inside the same queue as everyday metadata saves.
  return saves.run(id, async () => {
    const meta = metaFromSession(session);
    if (editPullRequests) {
      meta.pullRequestEdits = editPullRequests(meta.pullRequestEdits);
      if (meta.pullRequestEdits === session.pullRequestEdits) return;
    }
    await writeFileAtomic(sessionMetaPath(id), JSON.stringify(meta, null, 2));
    if (editPullRequests) session.pullRequestEdits = meta.pullRequestEdits;
  });
}
