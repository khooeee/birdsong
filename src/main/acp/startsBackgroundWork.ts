import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";

/** A tool call that leaves a command or subagent running after the turn, such as Claude Code's `run_in_background`. */
export function startsBackgroundWork(tool: ToolCallUpdate): boolean {
  return (tool.rawInput as { run_in_background?: unknown } | null | undefined)?.run_in_background === true;
}
