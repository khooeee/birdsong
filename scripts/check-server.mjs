/**
 * Runs the real `birdsong-server` in a throwaway home folder and checks what other devices and the terminal rely on.
 * It never touches this computer's sessions. Run with `npm run server:build && node scripts/check-server.mjs`.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { WebSocket } from "ws";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const command = join(root, "assets", "server", "birdsong-server.mjs");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
// Short, because a Unix socket's path can't be long.
const home = mkdtempSync(join(process.platform === "darwin" ? "/tmp" : tmpdir(), "bs-"));
const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: "", XDG_DATA_HOME: "" };
const data = process.platform === "darwin" ? join(home, "Library/Application Support/Birdsong") : join(home, ".config/Birdsong");
const running = new Set();

after(() => {
  for (const child of running) child.kill("SIGKILL");
  rmSync(home, { recursive: true, force: true });
});

function start(...args) {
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

async function serve() {
  const child = start();
  for (let tries = 0; !child.output.includes("is running."); tries++) {
    assert.ok(tries < 200 && child.exitCode === null, `The server did not start:\n${child.output}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return child;
}

async function freePort() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  server.close();
  return port;
}

const controlPort = await freePort();
mkdirSync(join(data, "settings"), { recursive: true });
writeFileSync(join(data, "settings", "birdsong.json"), JSON.stringify({ version: 2, settings: { controlPort } }));
let server = await serve();

test("a second server refuses to share the sessions", async () => {
  const second = start();
  assert.equal(await second.ended, 1);
  assert.match(second.output, /already running/);
});

test("a desktop window on another computer connects and reads the sessions", async () => {
  const { token } = JSON.parse(readFileSync(join(data, "control-token.json"), "utf8"));
  const socket = new WebSocket(`ws://127.0.0.1:${controlPort}/desktop`, { headers: { Authorization: `Bearer ${token}` } });
  const messages = [];
  socket.on("message", (message) => messages.push(JSON.parse(String(message))));
  await once(socket, "open");
  socket.send(JSON.stringify({ type: "call", id: 1, channel: "settings:get", args: [] }));
  while (!messages.some(({ type }) => type === "result")) await once(socket, "message");
  assert.deepEqual(messages[0], { type: "hello", version });
  assert.ok(messages.some(({ type }) => type === "sessions"));
  assert.equal(messages.find(({ type }) => type === "result").value.controlPort, controlPort);
  socket.close();
});

test("a phone needs the pairing token", async () => {
  const { token } = JSON.parse(readFileSync(join(data, "control-token.json"), "utf8"));
  const read = (bearer) => fetch(`http://127.0.0.1:${controlPort}/sessions`, { headers: { Authorization: `Bearer ${bearer}` } });
  assert.equal((await read("wrong")).status, 401);
  assert.deepEqual((await (await read(token)).json()).pinned, []);
});

test("a killed server leaves nothing behind that stops the next one", async () => {
  server.kill("SIGKILL");
  await server.ended;
  server = await serve();
});

test("asked to stop, it saves and exits cleanly", async () => {
  server.kill("SIGTERM");
  assert.equal(await server.ended, 0);
});
