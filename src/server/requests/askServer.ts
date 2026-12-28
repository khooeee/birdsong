import { once } from "node:events";
import { createConnection } from "node:net";
import { createInterface } from "node:readline";
import type { ServerRequests } from "./ServerRequests";
import { socketPath } from "./socketPath";

type Reply = { value?: unknown; error?: string };
type Options = {
  /** Also wait until the server has exited. */
  untilExit?: boolean;
};

/** Ask the running server; null when none is running. Throws what the server answered when it failed. */
export async function askServer<Name extends keyof ServerRequests>(
  name: Name,
  args: Parameters<ServerRequests[Name]>,
  { untilExit = false }: Options = {},
): Promise<{ value: Awaited<ReturnType<ServerRequests[Name]>> } | null> {
  const socket = createConnection(socketPath);
  try {
    await once(socket, "connect");
  } catch {
    return null;
  }
  const closed = new Promise<void>((resolve) => socket.once("close", () => resolve()));
  // Also closes with an error when the server exits first.
  socket.on("error", () => undefined);
  const line = new Promise<string>((resolve) => createInterface({ input: socket }).once("line", resolve));
  socket.write(`${JSON.stringify({ name, args })}\n`);
  const answer = await Promise.race([line, closed.then(() => null)]);
  if (answer === null) {
    if (untilExit) return { value: undefined as Awaited<ReturnType<ServerRequests[Name]>> };
    throw new Error("The server stopped before it answered.");
  }
  const { value, error } = JSON.parse(answer) as Reply;
  if (error !== undefined) {
    socket.destroy();
    throw new Error(error);
  }
  if (untilExit) await closed;
  socket.destroy();
  return { value: value as Awaited<ReturnType<ServerRequests[Name]>> };
}
