import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";
import { isRecord } from "../../shared/isRecord";

/** Tool inputs that ask for a background command or subagent: Claude Code, Grok, then OpenCode and Kilo. */
const INPUT_FLAGS = ["run_in_background", "is_background", "background"];

/** A tool call update that says a command or subagent keeps running after the turn. Every agent marks it its own way. */
export function startsBackgroundWork({ rawInput, rawOutput, _meta }: ToolCallUpdate): boolean {
  if (isRecord(rawInput) && INPUT_FLAGS.some((flag) => rawInput[flag] === true)) return true;
  return movedToBackground(rawOutput) || (isRecord(_meta) && marksBackground(_meta));
}

/** Grok and OpenCode also move a slow command to the background, which only its result says. */
function movedToBackground(rawOutput: unknown): boolean {
  if (!isRecord(rawOutput)) return false;
  if (rawOutput.type === "BackgroundTaskStarted") return true;
  return isRecord(rawOutput.metadata) && rawOutput.metadata.status === "running";
}

function marksBackground(meta: Record<string, unknown>): boolean {
  // Devin, then Mistral Vibe.
  if (meta["cognition.ai/background"] === true || meta.tool_name === "process.start") return true;
  // Claude Code, also for a command it moved to the background later.
  const air = isRecord(meta.jetbrains) ? meta.jetbrains.air : undefined;
  return isRecord(air) && isRecord(air.asyncTasks) && air.asyncTasks.backgrounded === true;
}
