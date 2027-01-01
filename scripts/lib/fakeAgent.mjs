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
    const text = params.prompt[0].text;
    appendFileSync(promptFile, `${JSON.stringify(text)}\n`);
    const notify = (update) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", method: "session/update", params: { sessionId: params.sessionId, update } })}\n`);
    if (text === "bg-start") {
      for (const [toolCallId, command, exitCode] of [["bg-1", "npm run build", 0], ["bg-2", "npm test", 1], ["bg-3", "npm run dev", null]]) {
        notify({ sessionUpdate: "tool_call", toolCallId, title: command, status: "in_progress", _meta: { "cognition.ai/background": true, "cognition.ai/backgroundCommand": command } });
        if (exitCode !== null) {
          notify({ sessionUpdate: "tool_call_update", toolCallId, status: exitCode ? "failed" : "completed", _meta: { "cognition.ai/inferenceToolName": "exec", terminal_exit: { exit_code: exitCode } } });
        }
      }
    } else if (text === "bg-finish") {
      notify({ sessionUpdate: "tool_call_update", toolCallId: "bg-3", status: "completed", _meta: { "cognition.ai/inferenceToolName": "exec", terminal_exit: { exit_code: 0 } } });
    }
    return answer({ result: { stopReason: "end_turn" } });
  }
  if (mode === "ok") answer({ result: { sessionId: "fake" } });
});
