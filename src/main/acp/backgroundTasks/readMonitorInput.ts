import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";
import { isRecord } from "../../../shared/isRecord";

/** Claude ends a monitor after 30 minutes, even when asked for longer. */
const MAX_TIMEOUT_MS = 30 * 60_000;

export interface MonitorInput {
  target?: string;
  webSocket: boolean;
  timeoutMs?: number;
}

/** Reads what a Claude Monitor tool call watches and its time limit from its input. */
export function readMonitorInput(tool: ToolCallUpdate, update: ToolCallUpdate): MonitorInput | null {
  if (!isMonitorCall(tool, update) || !isRecord(tool.rawInput)) return null;
  const { command, ws, timeout_ms: timeoutMs } = tool.rawInput;
  const webSocket = ws !== undefined && ws !== null;
  const wsUrl = isRecord(ws) && typeof ws.url === "string" && ws.url.trim() ? ws.url.trim() : undefined;
  const cmd = typeof command === "string" && command.trim() ? command.trim() : undefined;
  const target = webSocket ? wsUrl : cmd;
  const limit = typeof timeoutMs === "number" && Number.isFinite(timeoutMs) && timeoutMs > 0 ? Math.min(timeoutMs, MAX_TIMEOUT_MS) : undefined;
  if (!webSocket && !target && limit === undefined) return null;
  return { target, webSocket, timeoutMs: limit };
}

function isMonitorCall(tool: ToolCallUpdate, update: ToolCallUpdate): boolean {
  if (tool.name === "Monitor" || update.name === "Monitor") return true;
  const meta = update._meta;
  return isRecord(meta) && isRecord(meta.claudeCode) && meta.claudeCode.toolName === "Monitor";
}
