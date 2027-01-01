// Runs inside one Agent 37 sandbox. Binary frames carry ACP, text frames carry
// the session's snooze requests. Only Birdsong connects, through Agent 37's edge.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { WebSocketServer } from "ws";

const [port, path, mcpPort] = process.argv.slice(2);
const server = new WebSocketServer({ port: Number(port), path, perMessageDeflate: false });
const startup = setTimeout(() => process.exit(1), 45_000);

server.once("connection", (socket) => {
  clearTimeout(startup);
  server.close();
  const child = spawn("./node_modules/.bin/claude-agent-acp", [], {
    detached: true,
    stdio: ["pipe", "pipe", "ignore"],
  });

  // End this process group even if the Mac disappears without closing TCP.
  let lastPing = Date.now();
  const timeout = setInterval(() => {
    if (Date.now() - lastPing > 75_000) stop();
  }, 15_000);
  socket.on("ping", () => { lastPing = Date.now(); });
  function stop() {
    clearInterval(timeout);
    try { process.kill(-child.pid, "SIGTERM"); } catch {}
    process.exit(0);
  }
  socket.on("error", stop);
  socket.on("close", stop);
  child.on("exit", stop);
  child.on("error", stop);
  child.stdin.on("error", stop);
  child.stdout.on("data", (chunk) => socket.send(chunk));

  let nextId = 0;
  const pending = new Map();
  const mcp = createServer(async (req, res) => {
    if (req.method !== "POST") return res.writeHead(405).end();
    try {
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 16384) return res.writeHead(413).end();
      }
      const message = JSON.parse(body);
      if (message.id == null) return res.writeHead(202).end();
      const id = ++nextId;
      pending.set(id, res);
      res.on("close", () => pending.delete(id));
      socket.send(JSON.stringify({ id, message }));
    } catch {
      res.writeHead(400).end();
    }
  });
  mcp.on("error", stop);
  mcp.listen(Number(mcpPort), "127.0.0.1");
  socket.on("message", (data, binary) => {
    if (binary) return child.stdin.write(data);
    const { id, reply } = JSON.parse(data);
    pending.get(id)?.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(reply));
  });
});
