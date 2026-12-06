import { loadWorkingFolders } from "../workingFolders/loadWorkingFolders";
import * as fs from "node:fs/promises";
import { isAgentKind } from "../../shared/agentKind";
import type { SessionModelConfig, SessionUsage } from "../../shared/session";
import type { ManagedSession } from "../sessions/ManagedSession";
import { isMissingFile } from "./isMissingFile";
import { sessionMetaPath } from "./userDataPaths";
import { writeFileAtomic } from "./writeFileAtomic";

/** The fields of a session saved in its folder's meta file. */
export type SessionMeta = Pick<
  ManagedSession,
  | "title"
  | "agent"
  | "cwd"
  | "workingFolders"
  | "agentSessionId"
  | "usage"
  | "modelConfig"
  | "planningMode"
  | "cron"
  | "autoTitle"
  | "resumeAt"
  | "resumePrompt"
  | "interrupted"
  | "unread"
  | "handoffPending"
>;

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
  const { model, effort, modelValue, effortValue } = value as SessionModelConfig;
  return {
    model: typeof model === "string" ? model : undefined,
    effort: typeof effort === "string" ? effort : undefined,
    modelValue: typeof modelValue === "string" ? modelValue : undefined,
    effortValue: typeof effortValue === "string" ? effortValue : undefined,
  };
}

export async function loadSessionMeta(sessionId: string): Promise<SessionMeta | null> {
  try {
    const raw = await fs.readFile(sessionMetaPath(sessionId), "utf8");
    if (!raw.trim()) return null;
    const parsed = JSON.parse(raw) as SessionMeta & { paused?: unknown };
    // A session of an agent Birdsong no longer runs (e.g. Prime Agent) cannot reopen.
    if (!isAgentKind(parsed.agent)) return null;
    return {
      title: parsed.title,
      agent: parsed.agent,
      cwd: parsed.cwd,
      workingFolders: loadWorkingFolders(parsed.workingFolders),
      agentSessionId: parsed.agentSessionId ?? null,
      usage: readUsage(parsed.usage),
      modelConfig: readModelConfig(parsed.modelConfig),
      planningMode: typeof parsed.planningMode?.configId === "string" && typeof parsed.planningMode.previousValue === "string"
        ? parsed.planningMode : undefined,
      cron: parsed.cron === true || undefined,
      autoTitle: parsed.autoTitle === true || undefined,
      resumeAt: Number.isFinite(parsed.resumeAt) ? parsed.resumeAt : undefined,
      resumePrompt: Number.isFinite(parsed.resumeAt) && typeof parsed.resumePrompt === "string"
        ? parsed.resumePrompt
        : undefined,
      interrupted: (parsed.interrupted ?? parsed.paused) === true || undefined,
      unread: parsed.unread === true || undefined,
      handoffPending: parsed.handoffPending === true || undefined,
    };
  } catch (err) {
    if (isMissingFile(err)) return null;
    throw err;
  }
}

export async function saveSessionMeta(sessionId: string, meta: SessionMeta): Promise<void> {
  await writeFileAtomic(sessionMetaPath(sessionId), JSON.stringify(meta, null, 2));
}
