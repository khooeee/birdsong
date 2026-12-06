import type { IncomingMessage, ServerResponse } from "node:http";
import { isAgentKind } from "../../shared/agentKind";
import type { CronInput } from "../../shared/cronInput";
import { CronsStore } from "../crons/CronsStore";
import { deleteTriggeredReminder } from "../reminders/deleteTriggeredReminder";
import { listReminders } from "../reminders/listReminders";
import { saveReminder } from "../reminders/saveReminder";
import { cronsPath } from "../storage/userDataPaths";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** Crons and reminders for the mobile apps: list them, add one, or delete a triggered reminder. Other edits stay in Mac Settings. */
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
  if (method === "GET" && pathname === "/reminders") {
    sendJson(res, 200, await listReminders());
    return true;
  }
  if (method === "POST" && pathname === "/reminders") {
    const body = await readJson(req);
    const message = typeof body.message === "string" ? body.message : "";
    const dueAt = typeof body.dueAt === "string" ? body.dueAt : "";
    if (!message.trim()) throw new Error("message is required");
    if (!dueAt) throw new Error("dueAt is required");
    sendJson(res, 200, await saveReminder({ message, dueAt }));
    return true;
  }
  const reminderMatch = /^\/reminders\/([^/]+)$/.exec(pathname);
  if (method === "DELETE" && reminderMatch) {
    const removed = await deleteTriggeredReminder(decodeURIComponent(reminderMatch[1]!));
    if (removed) sendJson(res, 200, removed);
    else sendJson(res, 404, { error: "No triggered reminder with that id" });
    return true;
  }
  return false;
}

function parseCronInput(body: Record<string, unknown>): CronInput {
  const target = body.target ?? "new";
  if (target !== "new" && target !== "home") throw new Error("target must be new or home");
  const cron = typeof body.cron === "string" ? body.cron.trim() : "";
  const prompt = typeof body.prompt === "string" ? body.prompt : "";
  if (!cron) throw new Error("cron is required");
  if (!prompt.trim()) throw new Error("prompt is required");
  const common = { cron, prompt, enabled: body.enabled === true };
  if (target === "home") return { target, ...common };
  const title = typeof body.title === "string" && body.title.trim() ? body.title : undefined;
  if (!isAgentKind(body.agent)) throw new Error("agent is required");
  const cwd = typeof body.cwd === "string" ? body.cwd.trim() : "";
  if (!cwd) throw new Error("cwd is required");
  return { ...(title ? { title } : {}), agent: body.agent, cwd, ...common, pin: body.pin === true };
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
