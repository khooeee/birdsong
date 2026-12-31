/**
 * Runs the real `birdsong-server` in a throwaway home folder and checks what other devices and the terminal rely on.
 * It never touches this computer's sessions. Run with `npm run server:build && node scripts/check-server.mjs`.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { get } from "node:https";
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
  const socket = new WebSocket(`ws://127.0.0.1:${controlPort}/desktop`, { headers: { Authorization: `Bearer ${token()}` } });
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
  const read = (bearer) => fetch(`http://127.0.0.1:${controlPort}/sessions`, { headers: { Authorization: `Bearer ${bearer}` } });
  assert.equal((await read("wrong")).status, 401);
  assert.deepEqual((await (await read(token())).json()).pinned, []);
});

test("a phone gets a diagram as an image, and a mistake is refused", async () => {
  const draw = (source, scale = 2) => fetch(`http://127.0.0.1:${controlPort}/diagrams`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ source, theme: "dark", scale }),
  });
  const reply = await draw("flowchart LR\n  A[Start 👩‍💻] --> B[日本語]");
  assert.equal(reply.status, 200);
  const { png, width } = await reply.json();
  const image = Buffer.from(png, "base64");
  assert.equal(image.toString("latin1", 1, 4), "PNG");
  assert.ok(Math.abs(image.readUInt32BE(16) - width * 2) <= 2);
  const wide = Array.from({ length: 200 }, (_, i) => `N${i} --> N${i + 1}`).join("\n");
  const shrunk = Buffer.from((await (await draw(`flowchart LR\n${wide}`, 16)).json()).png, "base64");
  assert.ok(shrunk.readUInt32BE(16) <= 8001);
  assert.equal((await draw("flowchart LR\n  A[Start -->")).status, 422);
});

test("a killed server leaves nothing behind that stops the next one", async () => {
  server.kill("SIGKILL");
  await server.ended;
  server = await serve();
});

/** Run a command to its end; its output. */
async function run(...args) {
  const child = start(...args);
  const code = await child.ended;
  assert.equal(code, 0, child.output);
  return child.output;
}

async function refused(expected, ...args) {
  const child = start(...args);
  assert.equal(await child.ended, 1);
  assert.match(child.output, expected);
}

const token = () => JSON.parse(readFileSync(join(data, "control-token.json"), "utf8")).token;

test("commands turn the local network on and off", async () => {
  assert.match(await run("pair"), /No other device can connect yet/);
  const port = await freePort();
  const paired = await run("local", "on", "--port", String(port));
  assert.match(paired, new RegExp(`birdsong://\\S+:${port}\\?token=${token()}&\\S*cert=`));
  const answers = () => new Promise((resolve) => {
    const options = { rejectUnauthorized: false, headers: { Authorization: `Bearer ${token()}`, Host: "this-computer.local" } };
    get(`https://127.0.0.1:${port}/sessions`, options, (response) => resolve(response.statusCode)).on("error", () => resolve(null));
  });
  assert.equal(await answers(), 200);
  assert.match(await run("status"), new RegExp(`on, port ${port}`));
  await run("local", "off");
  assert.equal(await answers(), null);
});

test("a new link replaces the old one and forgets the phones that get alerts", async () => {
  const before = token();
  const register = () => fetch(`http://127.0.0.1:${controlPort}/devices`, {
    method: "POST",
    headers: { Authorization: `Bearer ${before}`, "Content-Type": "application/json" },
    body: JSON.stringify({ platform: "fcm", token: "a-lost-phone-alert-token" }),
  });
  const alerted = () => JSON.parse(readFileSync(join(data, "push-devices.json"), "utf8")).devices.length;
  assert.equal((await register()).status, 200);
  assert.equal(alerted(), 1);
  await run("new-link");
  assert.notEqual(token(), before);
  assert.equal(alerted(), 0);
  assert.equal((await register()).status, 401);
});

test("a key is piped in, kept from other accounts, and removed", async () => {
  const child = spawn(process.execPath, [command, "key", "voice"], { env, stdio: ["pipe", "ignore", "inherit"] });
  child.stdin.end("not-a-real-key\n");
  assert.deepEqual(await once(child, "exit"), [0, null]);
  assert.equal(statSync(join(data, "inworld-key.enc.server")).mode & 0o777, 0o600);
  assert.match(await run("status"), /Voice key: +saved/);
  await run("key", "voice", "--remove");
  assert.match(await run("status"), /Voice key: +none/);
});

test("mistyped commands say what is wrong", async () => {
  await refused(/there is no pear command/, "pear");
  await refused(/isn't a port/, "local", "on", "--port", "99999");
  await refused(/Say on or off/, "tailscale");
  await refused(/stays out of your shell's history/, "key", "voice", "secret");
});

test("only this account can reach the commands' socket", () => {
  assert.equal(statSync(join(home, ".birdsong", "server.sock")).mode & 0o777, 0o600);
});

const [mode, pids, prompts] = ["agent-mode", "agent-pids", "agent-prompts"].map((name) => join(home, name));

/** Installs the fake agent as Devin. */
function installAgent() {
  const bin = join(home, ".local", "bin");
  mkdirSync(bin, { recursive: true });
  const agent = [process.execPath, join(root, "scripts", "lib", "fakeAgent.mjs"), mode, pids, prompts].map((word) => `"${word}"`);
  writeFileSync(join(bin, "devin"), `#!/bin/sh\nexec ${agent.join(" ")}\n`, { mode: 0o755 });
}

async function call(method, path, body) {
  const headers = { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" };
  const response = await fetch(`http://127.0.0.1:${controlPort}${path}`, { method, headers, body: body && JSON.stringify(body) });
  return { ...(await response.json()), code: response.status };
}

async function until(what, check) {
  for (let tries = 0; !(await check()); tries++) {
    assert.ok(tries < 100, `Timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

test("a message its agent never gets stays in the transcript, and Stop calls off one that hangs", async () => {
  installAgent();
  const started = () => readFileSync(pids, "utf8").trim().split("\n").map(Number);
  const alive = (pid) => { try { return process.kill(pid, 0); } catch { return false; } };

  writeFileSync(mode, "ok");
  const { id } = await call("POST", "/sessions", { agent: "devin", cwd: home, title: "Unsent" });
  const session = () => call("GET", `/sessions/${id}`);
  const lastTurn = async () => (await call("GET", `/sessions/${id}/transcript`)).turns.at(-1);
  const send = async (text) => {
    const { revision } = await call("PUT", `/sessions/${id}/draft`, { text });
    return call("POST", `/sessions/${id}/prompt`, { text, draftRevision: revision });
  };
  const draft = () => JSON.parse(readFileSync(join(data, "sessions", id, "draft.json"), "utf8")).text;
  assert.equal((await session()).status, "ready");
  process.kill(started().at(-1));
  await until("the agent to exit", async () => (await session()).status === "error");

  writeFileSync(mode, "refuse");
  assert.match((await send("first")).error, /account is closed/);
  let turn = await lastTurn();
  assert.equal(turn.user.text, "first");
  assert.match(turn.user.unsent, /^Couldn't send: .*account is closed/);
  assert.equal((await session()).status, "error");
  assert.equal(draft(), "");
  await until("the refusing agent to end", () => !alive(started().at(-1)));

  writeFileSync(mode, "hang");
  const before = started().length;
  const sending = send("second");
  await until("the hanging agent to start", () => started().length > before);
  await call("POST", `/sessions/${id}/cancel`);
  assert.equal((await sending).code, 200);
  turn = await lastTurn();
  assert.deepEqual([turn.user.text, turn.user.unsent, turn.status], ["second", "Stopped before it was sent", "stopped"]);
  assert.equal((await session()).status, "idle");
  assert.equal(draft(), "");
  await until("the hanging agent to end", () => !alive(started().at(-1)));

  writeFileSync(mode, "ok");
  assert.equal((await send("third")).code, 200);
  await until("the turn to finish", async () => (await lastTurn()).status === "complete");
  turn = await lastTurn();
  assert.deepEqual([turn.user.text, turn.user.unsent], ["third", undefined]);
  assert.equal((await session()).status, "ready");
});

test("a todo starts no agent, survives a restart, and goes along with the next message the agent takes", async () => {
  const todo = "Buy more books\n\nOr make some, long enough that a session's usual title would be cut";
  const agents = readFileSync(pids, "utf8");
  assert.match((await call("POST", "/sessions", { agent: "devin", cwd: home, todo: true })).error, /needs a prompt/);
  const { id, title, status } = await call("POST", "/sessions", { agent: "devin", cwd: home, prompt: todo, todo: true });
  const turns = async () => (await call("GET", `/sessions/${id}/transcript`)).turns;
  const firstMessage = async () => (await turns())[0].user;
  assert.deepEqual([title, status], [todo, "idle"]);
  assert.deepEqual((await turns()).map(({ user }) => [user.text, user.todo, user.unsent]), [[todo, "waiting", "Not sent"]]);
  await run("stop");
  server = await serve();
  assert.equal((await firstMessage()).todo, "waiting");
  assert.equal(readFileSync(pids, "utf8"), agents);

  const send = async (text) => {
    await call("POST", `/sessions/${id}/prompt`, { text });
    await until(`${text} to finish`, async () => {
      const last = (await turns()).at(-1);
      return last.user.text === text && last.status !== "running";
    });
  };
  writeFileSync(mode, "refuse");
  await send("too early");
  assert.equal((await firstMessage()).todo, "waiting");
  writeFileSync(mode, "ok");
  await send("do it");
  assert.equal((await firstMessage()).todo, "sent");
  await send("thanks");
  const received = readFileSync(prompts, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(received.slice(-2), [`${todo}\n\ndo it`, "thanks"]);
});

test("a phone sees CPU and memory use, and which session it goes to", async () => {
  const headers = { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" };
  const at = (path) => `http://127.0.0.1:${controlPort}${path}`;
  const { unpinned: [{ id }] } = await (await fetch(at("/sessions"), { headers })).json();
  const command = JSON.stringify({ command: "while :; do :; done" });
  assert.equal((await fetch(at(`/sessions/${id}/shell`), { method: "POST", headers, body: command })).status, 200);
  const stream = await fetch(at("/events"), { headers, signal: AbortSignal.timeout(10_000) });
  let text = "";
  let load;
  for await (const chunk of stream.body.pipeThrough(new TextDecoderStream())) {
    text += chunk;
    load = /^event: systemLoad\ndata: (.*)\n\n/m.exec(text)?.[1];
    if (load) break;
  }
  await fetch(at(`/sessions/${id}/cancel`), { method: "POST", headers });
  const { cpu, memory, rows } = JSON.parse(load);
  assert.ok(cpu.percent > 0 && cpu.percent <= 100);
  assert.ok(memory.percent > 0 && memory.percent <= 100 && memory.usedBytes < memory.totalBytes);
  assert.deepEqual(rows.map(({ kind }) => kind), ["session", "birdsong", "other"]);
  assert.equal(rows[0].sessionId, id);
  assert.ok(rows[0].cpuPercent > 0 && rows[0].memoryBytes > 0 && rows[1].memoryBytes > 0);
});

test("told to stop, it saves and exits cleanly", async () => {
  assert.match(await run("stop"), /Stopped/);
  assert.equal(server.exitCode, 0);
  assert.match(await run("stop"), /isn't running/);
  await refused(/isn't running/, "status");
});

test("a signal stops it cleanly too", async () => {
  server = await serve();
  server.kill("SIGTERM");
  assert.equal(await server.ended, 0);
});
