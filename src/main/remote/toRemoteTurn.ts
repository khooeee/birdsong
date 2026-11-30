import { isReminderTurn } from "../../shared/isReminderTurn";
import type { TranscriptTurn } from "../../shared/transcript";
import type { RemoteTurn } from "./RemoteTurn";

function latestActivity(turn: TranscriptTurn): string | undefined {
  const last = turn.events.at(-1);
  if (!last) return undefined;
  if (last.role === "thought") return "Thinking";
  return last.toolTitle || undefined;
}

/** User messages sent into a running turn. The opening prompt lives on `turn.user`, not here. */
function steerTexts(turn: TranscriptTurn): string[] | undefined {
  const texts = turn.events.filter((event) => event.role === "user" && event.text).map((event) => event.text);
  return texts.length ? texts : undefined;
}

/** Drop thoughts, tool calls and file diffs so streaming a turn to a phone stays small. */
export function toRemoteTurn(turn: TranscriptTurn): RemoteTurn {
  return {
    id: turn.id,
    at: turn.at,
    status: turn.status,
    // The iOS app has no reminder row; label it so it doesn't read as a prompt.
    user: isReminderTurn(turn) ? `⏰ Reminder: ${turn.user.text}` : turn.user?.text ?? "Claude started a turn",
    agentStarted: turn.user ? undefined : true,
    queued: turn.user?.queued || undefined,
    assistant: turn.assistant?.text ?? null,
    steers: steerTexts(turn),
    activity: turn.status === "running" ? latestActivity(turn) : undefined,
  };
}
