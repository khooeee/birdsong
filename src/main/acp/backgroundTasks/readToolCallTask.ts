import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";
import { isRecord } from "../../../shared/isRecord";
import type { BackgroundTaskUpdate } from "./BackgroundTaskUpdate";
import { toolCallText } from "./toolCallText";

/** A background task that an agent reports only on the command's tool call: Devin and OpenCode. */
export function readToolCallTask(tool: ToolCallUpdate, update: ToolCallUpdate): BackgroundTaskUpdate | null {
  return devinTask(tool, update) ?? opencodeTask(tool, update);
}

/** Devin keeps the tool call open for as long as the command runs. */
function devinTask(tool: ToolCallUpdate, { toolCallId, status, _meta }: ToolCallUpdate): BackgroundTaskUpdate | null {
  if (!isRecord(_meta)) return null;
  if (_meta["cognition.ai/background"] === true) {
    const command = _meta["cognition.ai/backgroundCommand"];
    const name = typeof command === "string" ? command : tool.title ?? "Command";
    return { type: "started", key: toolCallId, toolCallId, name, canStop: false };
  }
  if (!("cognition.ai/inferenceToolName" in _meta) || (status !== "completed" && status !== "failed")) return null;
  const exit = isRecord(_meta.terminal_exit) ? _meta.terminal_exit : {};
  const failed = status === "failed" || (typeof exit.exit_code === "number" && exit.exit_code !== 0);
  return { type: "ended", key: toolCallId, state: exit.signal ? "stopped" : failed ? "failed" : "completed" };
}

/** OpenCode ends the tool call at once and never reports the command's end, so its process is watched. */
function opencodeTask(tool: ToolCallUpdate, { toolCallId, rawOutput, content }: ToolCallUpdate): BackgroundTaskUpdate | null {
  const metadata = isRecord(rawOutput) ? rawOutput.metadata : undefined;
  if (!isRecord(metadata) || metadata.status !== "running" || typeof metadata.pid !== "number") return null;
  return {
    type: "started",
    key: `process ${metadata.pid}`,
    toolCallId,
    name: tool.title ?? "Command",
    canStop: false,
    outputPath: /^Output is streaming to: (\/.+)$/m.exec(toolCallText(content))?.[1],
    pid: metadata.pid,
  };
}
