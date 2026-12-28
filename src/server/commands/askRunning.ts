import { askServer } from "../requests/askServer";
import type { ServerRequests } from "../requests/ServerRequests";

/** Ask the server, which has to be running. */
export async function askRunning<Name extends keyof ServerRequests>(
  name: Name,
  ...args: Parameters<ServerRequests[Name]>
): Promise<Awaited<ReturnType<ServerRequests[Name]>>> {
  const reply = await askServer(name, args);
  if (!reply) throw new Error("The server isn't running. Start it with birdsong-server, then try again.");
  return reply.value;
}
