import type { IncomingMessage, ServerResponse } from "node:http";
import { isAgentKind } from "../../shared/agentKind";
import type { CronInput } from "../../shared/cronInput";
import { nonBlankText } from "../../shared/nonBlankText";
import { CronsStore } from "../crons/CronsStore";
import { parseCronAction } from "../crons/parseCronAction";
import { parseModelChoices } from "../sessions/parseModelChoices";
import { cronsPath } from "../storage/userDataPaths";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** Crons over the control API: list them or add one. Other edits stay in Mac Settings. */
export async function handleScheduleRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
): Promise<boolean> {
  if (method === "GET" && pathname === "/crons") {
    sendJson(res, 200, await new CronsStore(cronsPath()).read());
    return true;
  }
  if (method === "POST" && pathname === "/crons") {
    sendJson(res, 200, await addCron(parseCronInput(await readJson(req))));
    return true;
  }
  return false;
}

function parseCronInput(body: Record<string, unknown>): CronInput {
  const target = body.target ?? "new";
  if (target === "home") throw new Error("Home crons are no longer supported; use target \"new\" with agent and cwd");
  if (target !== "new") throw new Error("target must be new");
  const cron = typeof body.cron === "string" ? body.cron.trim() : "";
  if (!cron) throw new Error("cron is required");
  const common = { cron, ...parseCronAction(body), enabled: body.enabled === true };
  const title = nonBlankText(body.title);
  if (!isAgentKind(body.agent)) throw new Error("agent is required");
  const cwd = typeof body.cwd === "string" ? body.cwd.trim() : "";
  if (!cwd) throw new Error("cwd is required");
  return { ...(title ? { title } : {}), agent: body.agent, ...parseModelChoices(body), cwd, ...common, pin: body.pin === true };
}

/** Append one cron, re-reading once if the list changed under this request. */
async function addCron(input: CronInput) {
  const store = new CronsStore(cronsPath());
  for (let attempt = 0; attempt < 2; attempt++) {
    const snapshot = await store.read();
    if (snapshot.errors.length) throw new Error(`crons.json needs fixing: ${snapshot.errors.join("; ")}`);
    try {
      return await store.save([...snapshot.crons, input], snapshot.revision);
    } catch (error) {
      if (attempt === 0 && error instanceof Error && error.message.includes("changed outside")) continue;
      throw error;
    }
  }
  throw new Error("Crons changed outside this request. Try again.");
}
