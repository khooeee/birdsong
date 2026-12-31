/**
 * A minimal ACP agent for `check-server.mjs`. The file named by its first argument says how it opens a session:
 * `ok`, `refuse` or `hang`. With `refuse` it turns down prompts too. It adds its process id to the file named by the
 * second, and each prompt it accepts to the one named by the third.
 */
import { appendFileSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline";

const [, , modeFile, pidFile, promptFile] = process.argv;
appendFileSync(pidFile, `${process.pid}\n`);

createInterface({ input: process.stdin }).on("line", (line) => {
  const { id, method, params } = JSON.parse(line);
  if (id === undefined) return;
  const answer = (reply) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, ...reply })}\n`);
  if (method === "initialize") return answer({ result: { protocolVersion: 1, agentCapabilities: { loadSession: true } } });
  const mode = readFileSync(modeFile, "utf8");
  if (mode === "refuse") return answer({ error: { code: -32603, message: "The account is closed" } });
  if (method === "session/prompt") {
    appendFileSync(promptFile, `${JSON.stringify(params.prompt[0].text)}\n`);
    return answer({ result: { stopReason: "end_turn" } });
  }
  if (mode === "ok") answer({ result: { sessionId: "fake" } });
});
