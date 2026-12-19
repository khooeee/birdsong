import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { createInterface } from "node:readline";
import { isRecord } from "../../shared/isRecord";
import { cliEnv } from "../shellEnv/cliEnv";

interface UsageRpc {
  request(method: string, params?: object): Promise<unknown>;
  notify(method: string, params?: object): void;
}

interface PendingRequest {
  method: string;
  resolve(result: unknown): void;
  reject(error: Error): void;
}

/** Run a short-lived usage request sequence over a CLI's stdio transport. */
export async function withUsageRpc<T>(
  command: string,
  args: string[],
  framing: "lines" | "content-length",
  read: (rpc: UsageRpc) => Promise<T>,
): Promise<T> {
  const env = await cliEnv();
  const { StreamMessageReader, StreamMessageWriter } = await import("vscode-jsonrpc/node");
  const child = spawn(command, args, { cwd: tmpdir(), env, stdio: ["pipe", "pipe", "ignore"] });
  const pending = new Map<number, PendingRequest>();
  let nextId = 0;
  let failure: Error | undefined;

  const fail = (error: Error) => {
    failure ??= error;
    for (const request of pending.values()) request.reject(failure);
    pending.clear();
  };
  const receive = (message: unknown) => {
    if (!isRecord(message) || "method" in message || typeof message.id !== "number") return;
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if ("error" in message) request.reject(new Error(`${command} rejected ${request.method}`));
    else request.resolve(message.result);
  };

  const writer = framing === "content-length" ? new StreamMessageWriter(child.stdin) : undefined;
  let stopReading: () => void;
  if (writer) {
    const reader = new StreamMessageReader(child.stdout);
    reader.onError(fail);
    reader.listen(receive);
    stopReading = () => reader.dispose();
  } else {
    const lines = createInterface({ input: child.stdout });
    lines.on("line", (line) => {
      try {
        receive(JSON.parse(line));
      } catch {
        // Some CLI versions write diagnostic lines on stdout.
      }
    });
    stopReading = () => lines.close();
  }

  child.once("error", fail);
  child.once("close", (code) => fail(new Error(`${command} closed with exit code ${code}`)));
  child.stdin.on("error", fail);
  child.stdout.on("error", fail);
  const timeout = setTimeout(() => fail(new Error(`${command} usage request timed out`)), 15_000);

  const send = (method: string, params: object, id?: number) => {
    const message = { jsonrpc: "2.0", id, method, params };
    if (writer) void writer.write(message).catch(fail);
    else child.stdin.write(`${JSON.stringify(message)}\n`);
  };

  try {
    return await read({
      request: (method, params = {}) => new Promise((resolve, reject) => {
        if (failure) return reject(failure);
        const id = ++nextId;
        pending.set(id, { method, resolve, reject });
        send(method, params, id);
      }),
      notify: (method, params = {}) => send(method, params),
    });
  } finally {
    clearTimeout(timeout);
    stopReading();
    writer?.dispose();
    child.stdin.end();
    if (child.exitCode === null && child.signalCode === null) {
      const stop = setTimeout(() => child.kill("SIGKILL"), 1_000);
      stop.unref();
      child.once("exit", () => clearTimeout(stop));
    }
  }
}
