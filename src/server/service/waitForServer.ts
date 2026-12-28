import { setTimeout as delay } from "node:timers/promises";
import { askServer } from "../requests/askServer";
import type { ServerStatus } from "../requests/ServerStatus";
import { service } from "./currentService";

const TIMEOUT_MS = 60_000;

/** The status of the background server that was just started, once it answers. */
export async function waitForServer(): Promise<ServerStatus> {
  for (const end = Date.now() + TIMEOUT_MS; Date.now() < end; await delay(250)) {
    const reply = await askServer("status", []);
    if (reply) return reply.value;
  }
  throw new Error(`The server didn't start. See why with:\n  ${service.logCommand}`);
}
