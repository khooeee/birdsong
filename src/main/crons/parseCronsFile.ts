import * as os from "node:os";
import * as path from "node:path";
import { isAgentKind } from "../../shared/agentKind";
import { parseCronExpression } from "../../shared/parseCronExpression";
import { parseJsonEntries } from "../storage/parseJsonEntries";
import type { CronJob } from "./CronJob";
import { parseCronAction } from "./parseCronAction";

/** Validate parsed crons.json. Bad entries are skipped and described in `errors`. */
export function parseCronsFile(parsed: unknown): { jobs: CronJob[]; errors: string[] } {
  const { entries: jobs, errors } = parseJsonEntries(parsed, "crons", parseEntry);
  return { jobs, errors };
}

function parseEntry(entry: unknown): CronJob {
  if (!entry || typeof entry !== "object") throw new Error("expected an object");
  const raw = entry as Record<string, unknown>;
  const target = raw.target ?? "new";
  if (target !== "new" && target !== "home") throw new Error(`unknown target ${JSON.stringify(raw.target)}`);
  if (typeof raw.cron !== "string") throw new Error("cron is required");
  const { prompt, workflow } = parseCronAction(raw);
  const base = {
    cron: raw.cron,
    schedule: parseCronExpression(raw.cron),
    enabled: raw.enabled === true,
    prompt: prompt ?? "",
  };
  if (target === "home") return { ...base, target };
  const title = typeof raw.title === "string" && raw.title.trim() ? raw.title : undefined;
  if (!isAgentKind(raw.agent)) throw new Error(`unknown agent ${JSON.stringify(raw.agent)}`);
  if (typeof raw.cwd !== "string" || !raw.cwd.trim()) throw new Error("cwd is required");
  const cwd = raw.cwd.replace(/^~(?=$|\/)/, os.homedir());
  if (!path.isAbsolute(cwd)) throw new Error(`cwd must be absolute: ${raw.cwd}`);
  return { ...base, target, title, workflow, agent: raw.agent, cwd, pin: raw.pin === true };
}
