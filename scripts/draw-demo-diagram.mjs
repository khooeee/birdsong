/**
 * Redraws the iOS demo's sample diagram, in light and dark, with the real `birdsong-server` in a throwaway home folder.
 * Run it after changing the sample in `ios/Birdsong/Demo/DemoDiagram.swift` or how desktop draws diagrams:
 * `npm run server:build && node scripts/draw-demo-diagram.mjs`.
 */
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SCALE = 3;
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const demo = join(root, "ios/Birdsong/Demo");
const literal = /static let source = """\n([\s\S]*?)\n    """/.exec(readFileSync(join(demo, "DemoDiagram.swift"), "utf8"));
const source = literal[1].replace(/^ {4}/gm, "");

// Short, because a Unix socket's path can't be long.
const home = mkdtempSync("/tmp/bs-");
const data = process.platform === "darwin" ? join(home, "Library/Application Support/Birdsong") : join(home, ".config/Birdsong");
const probe = createServer().listen(0, "127.0.0.1");
await once(probe, "listening");
const { port } = probe.address();
probe.close();
mkdirSync(join(data, "settings"), { recursive: true });
writeFileSync(join(data, "settings", "birdsong.json"), JSON.stringify({ version: 2, settings: { controlPort: port } }));

const env = { ...process.env, HOME: home, XDG_CONFIG_HOME: "", XDG_DATA_HOME: "" };
const server = spawn(process.execPath, [join(root, "assets/server/birdsong-server.mjs")], { env, stdio: ["ignore", "pipe", "inherit"] });
try {
  await new Promise((resolve, reject) => {
    server.stdout.on("data", (chunk) => String(chunk).includes("is running.") && resolve());
    server.once("exit", () => reject(new Error("The server did not start.")));
  });
  const { token } = JSON.parse(readFileSync(join(data, "control-token.json"), "utf8"));
  for (const theme of ["light", "dark"]) {
    const reply = await fetch(`http://127.0.0.1:${port}/diagrams`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ source, theme, scale: SCALE }),
    });
    if (!reply.ok) throw new Error(await reply.text());
    writeFileSync(join(demo, `demo-diagram-${theme}.json`), (await reply.text()) + "\n");
  }
} finally {
  const ended = once(server, "exit");
  if (server.exitCode === null && server.kill()) await ended;
  rmSync(home, { recursive: true, force: true });
}
