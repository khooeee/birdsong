import type { SessionFinishSnooze } from "../../shared/sessionFinishSnooze";
import type { SessionFinish } from "./SessionFinish";

const leads = {
  finished: "finished",
  stopped: "was stopped before it finished",
  failed: "stopped with an error",
} as const;

/**
 * The prompt a snooze on another session sends when it ends, led by how that session ended and its id, so the agent
 * can read its transcript. Undefined when there is no prompt or the session was closed, which abandons its work.
 */
export function sessionWakePrompt(
  prompt: string | undefined, { sessionId, title }: SessionFinishSnooze, finish: SessionFinish,
): string | undefined {
  if (!prompt || finish === "closed") return undefined;
  return `Session "${title}" (${sessionId}) ${leads[finish]}.\n\n${prompt}`;
}
