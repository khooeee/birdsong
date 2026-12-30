import type { IncomingMessage, ServerResponse } from "node:http";
import type { SessionManager } from "../sessions/SessionManager";
import { readJson } from "./readJson";
import { sendJson } from "./sendJson";

/** GET /home reads the Home session; POST /home/fresh replaces it with an empty chat. Returns false for any other request. */
export async function handleHomeRequest(
  req: IncomingMessage,
  res: ServerResponse,
  method: string,
  pathname: string,
  sessions: SessionManager,
): Promise<boolean> {
  const fresh = method === "POST" && pathname === "/home/fresh";
  if (!fresh && !(method === "GET" && pathname === "/home")) return false;
  const stop = fresh && (await readJson(req)).stop === true;
  // Also checks that Home is on and its folder exists, so a failed request leaves the old chat open.
  let home = await sessions.home.ensure();
  if (fresh) {
    // 409 lets the phone ask before stopping a turn, then retry with stop.
    if (home.status === "running" && !stop) {
      sendJson(res, 409, { error: "Home is working." });
      return true;
    }
    // Windows showing the old chat move to the new one; the rest keep their current view.
    await sessions.home.startFresh(null);
    home = await sessions.home.ensure();
  }
  sendJson(res, 200, sessions.getSessionPayload(home.id) ?? home);
  return true;
}
