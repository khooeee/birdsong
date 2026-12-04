import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";

/** The shell command an execute tool call runs and its directory, falling back to `cwd`. */
export function toolCommand(tool: ToolCallUpdate, cwd: string): { command: string; cwd: string } | null {
  const input = tool.rawInput as { command?: unknown; cwd?: unknown } | undefined;
  // Older Claude adapters wrap the command title in backticks.
  const command = typeof input?.command === "string" ? input.command : tool.title?.replace(/^`([^]*)`$/, "$1");
  if (!command) return null;
  return { command, cwd: typeof input?.cwd === "string" ? input.cwd : cwd };
}
