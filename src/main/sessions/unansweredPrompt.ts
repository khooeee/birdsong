import { agentTurns } from "../../shared/agentTurns";
import type { TranscriptTurn } from "../../shared/transcript";

/** The last message, if a usage limit refused it before the agent did anything. */
export function unansweredPrompt(turns: TranscriptTurn[]): string | undefined {
  const last = agentTurns(turns).at(-1);
  if (last?.user?.role !== "user" || last.events.some((event) => event.role !== "system")) return undefined;
  // Claude Code sends the limit message as its reply too.
  const reply = last.assistant?.text.trim() ?? "";
  const refused = !reply || last.events.some((event) => event.text.includes(reply));
  return refused ? last.user.text : undefined;
}
