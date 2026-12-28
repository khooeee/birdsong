import { mkdirSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { dirname } from "node:path";
import { createInterface } from "node:readline";
import { errorMessage } from "../../shared/errorMessage";
import type { ServerRequests } from "./ServerRequests";
import { socketPath } from "./socketPath";

type Request = { name: keyof ServerRequests; args: unknown[] };

/** Take requests on a socket file only this account can open: one JSON line in, one out. */
export async function listenForRequests(answers: ServerRequests): Promise<void> {
  const server = createServer((socket) => {
    socket.on("error", () => undefined);
    createInterface({ input: socket }).once("line", async (line) => {
      try {
        const { name, args } = JSON.parse(line) as Request;
        if (!Object.hasOwn(answers, name)) throw new Error("The running server doesn't know this command. Restart it to finish updating.");
        const value = await (answers[name] as (...args: unknown[]) => Promise<unknown>)(...args);
        socket.write(`${JSON.stringify({ value })}\n`);
      } catch (error) {
        socket.write(`${JSON.stringify({ error: errorMessage(error) })}\n`);
      }
    });
  });
  mkdirSync(dirname(socketPath), { recursive: true });
  // A killed server leaves its socket file. The data lock says no other server is using it.
  rmSync(socketPath, { force: true });
  const umask = process.umask(0o177);
  try {
    const listening = new Promise<void>((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    server.listen(socketPath);
    await listening;
  } finally {
    process.umask(umask);
  }
}
