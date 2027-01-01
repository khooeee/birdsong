import * as os from "node:os";
import * as path from "node:path";
import { isAgentKind } from "../../shared/agentKind";
import { parseCronExpression } from "../../shared/parseCronExpression";
import { isRecord } from "../../shared/isRecord";
import { nonBlankText } from "../../shared/nonBlankText";
import { parseModelChoices } from "../sessions/parseModelChoices";
import type { CronJob } from "./CronJob";
import { parseCronAction } from "./parseCronAction";

/** Validate one crons.json entry, throwing what is wrong with it. */
export function parseCron(raw: unknown): CronJob {
  if (!isRecord(raw)) throw new Error("expected an object");
  const target = raw.target ?? "new";
  if (target === "home") {
    throw new Error("Home crons are no longer supported; edit this cron to start a new session with an agent and folder");
  }
  if (target !== "new") throw new Error(`unknown target ${JSON.stringify(raw.target)}`);
  if (typeof raw.cron !== "string") throw new Error("cron is required");
  const { prompt, workflow } = parseCronAction(raw);
  const base = {
    cron: raw.cron,
    schedule: parseCronExpression(raw.cron),
    enabled: raw.enabled === true,
    prompt: prompt ?? "",
  };
  const title = nonBlankText(raw.title);
  if (!isAgentKind(raw.agent)) throw new Error(`unknown agent ${JSON.stringify(raw.agent)}`);
  if (typeof raw.cwd !== "string" || !raw.cwd.trim()) throw new Error("cwd is required");
  const cwd = raw.cwd.replace(/^~(?=$|\/)/, os.homedir());
  if (!path.isAbsolute(cwd)) throw new Error(`cwd must be absolute: ${raw.cwd}`);
  return { ...base, target, title, workflow, agent: raw.agent, ...parseModelChoices(raw), cwd, pin: raw.pin === true };
}
