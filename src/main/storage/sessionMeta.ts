import { loadWorkingFolders } from "../workingFolders/loadWorkingFolders";
import * as fs from "node:fs/promises";
import { isAgentKind } from "../../shared/agentKind";
import type { SessionModelConfig, SessionUsage } from "../../shared/session";
import type { ManagedSession } from "../sessions/ManagedSession";
import { folderTitle } from "../../shared/folderTitle";
import { stripBirdsongContext } from "../../shared/stripBirdsongContext";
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
  | "paused"
  | "unread"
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

/** Repair auto titles saved before agent titles were cleaned of Birdsong context. */
function savedTitle(parsed: SessionMeta): string {
  if (parsed.autoTitle !== true || typeof parsed.title !== "string") return parsed.title;
  // A title that was only context falls back to the folder line a new session starts with.
  return stripBirdsongContext(parsed.title) || folderTitle(parsed.cwd ?? "", "", parsed.agent);
}

/** The mark, accepting the older `stopped` key in a saved file. */
function readPaused(parsed: SessionMeta): true | undefined {
  const saved = parsed as SessionMeta & { stopped?: boolean };
  return saved.paused === true || saved.stopped === true || undefined;
}

function savedStopped(parsed: SessionMeta): boolean {
  return (parsed as SessionMeta & { stopped?: boolean }).stopped === true;
}

export async function loadSessionMeta(sessionId: string): Promise<SessionMeta | null> {
  try {
    const raw = await fs.readFile(sessionMetaPath(sessionId), "utf8");
    if (!raw.trim()) return null;
    const parsed = JSON.parse(raw) as SessionMeta;
    // A session of an agent Birdsong no longer runs (e.g. Prime Agent) cannot reopen.
    if (!isAgentKind(parsed.agent)) return null;
    const meta: SessionMeta = {
      title: savedTitle(parsed),
      agent: parsed.agent,
      cwd: parsed.cwd,
      workingFolders: await loadWorkingFolders(parsed.workingFolders, parsed.cwd),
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
      paused: readPaused(parsed),
      unread: parsed.unread === true || undefined,
    };
    // Pin the first resolved root, and rewrite the older `stopped` key to `paused`.
    if (!Array.isArray(parsed.workingFolders) || savedStopped(parsed)) await saveSessionMeta(sessionId, meta);
    return meta;
  } catch (err) {
    if (isMissingFile(err)) return null;
    throw err;
  }
}

export async function saveSessionMeta(sessionId: string, meta: SessionMeta): Promise<void> {
  await writeFileAtomic(sessionMetaPath(sessionId), JSON.stringify(meta, null, 2));
}
