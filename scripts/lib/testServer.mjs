/** A `birdsong-server` in a throwaway home folder for `check-server.mjs`, and what a phone or the terminal can ask of it. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after } from "node:test";
import { fileURLToPath } from "node:url";

export const command = fileURLToPath(new URL("../../assets/server/birdsong-server.mjs", import.meta.url));
// Short, because a Unix socket's path can't be long.
export const home = mkdtempSync(join(process.platform === "darwin" ? "/tmp" : tmpdir(), "bs-"));
export const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: "", XDG_DATA_HOME: "" };
export const data = process.platform === "darwin" ? join(home, "Library/Application Support/Birdsong") : join(home, ".config/Birdsong");
const running = new Set();

after(() => {
  for (const child of running) child.kill("SIGKILL");
  rmSync(home, { recursive: true, force: true });
});

export const controlPort = await freePort();
mkdirSync(join(data, "settings"), { recursive: true });
writeFileSync(join(data, "settings", "birdsong.json"), JSON.stringify({ version: 2, settings: { controlPort } }));

export async function freePort() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  server.close();
  return port;
}

export function start(...args) {
  const child = spawn(process.execPath, [command, ...args], { env, stdio: ["ignore", "pipe", "pipe"] });
  running.add(child);
  child.output = "";
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => { child.output += chunk; });
  child.ended = once(child, "exit").then(([code]) => {
    running.delete(child);
    return code;
  });
  return child;
}

export async function serve() {
  const child = start();
  for (let tries = 0; !child.output.includes("is running."); tries++) {
    assert.ok(tries < 200 && child.exitCode === null, `The server did not start:\n${child.output}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return child;
}

/** Run a command to its end; its output. */
export async function run(...args) {
  const child = start(...args);
  const code = await child.ended;
  assert.equal(code, 0, child.output);
  return child.output;
}

export async function refused(expected, ...args) {
  const child = start(...args);
  assert.equal(await child.ended, 1);
  assert.match(child.output, expected);
}

export const token = () => JSON.parse(readFileSync(join(data, "control-token.json"), "utf8")).token;

/** One request as a paired phone sends it. */
export function request(method, path, body, { bearer = token(), signal } = {}) {
  const headers = { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" };
  return fetch(`http://127.0.0.1:${controlPort}${path}`, { method, headers, signal, body: body && JSON.stringify(body) });
}

/** The reply's JSON, with its HTTP status as `code`. */
export async function call(method, path, body) {
  const response = await request(method, path, body);
  return { ...(await response.json()), code: response.status };
}

export async function until(what, check) {
  for (let tries = 0; !(await check()); tries++) {
    assert.ok(tries < 100, `Timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}
