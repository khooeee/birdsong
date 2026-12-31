import { isHandoffTurn } from "../../shared/isHandoffTurn";
import { isNoticeTurn } from "../../shared/isNoticeTurn";
import { isShellTurn } from "../../shared/isShellTurn";
import { isUnsentTurn } from "../../shared/isUnsentTurn";
import { isVoiceTurn } from "../../shared/isVoiceTurn";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";

/** Longest message kept in a recent turn, and in an older one. */
const FULL_MESSAGE = 8_000;
const SHORT_MESSAGE = 2_000;
/** Tool calls, notes and shell output are context, not the work itself. */
const TOOL_LINE = 200;
const SHELL_OUTPUT = 2_000;

function head(text: string, max: number): string {
  const trimmed = text.trim();
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

function line(text: string, max: number): string {
  return head(text.replace(/\s+/g, " "), max);
}

/** A mid-turn step as one line, or null for steps the next agent doesn't need (thoughts, stop marks). */
function eventLine(item: TranscriptItem): string | null {
  const status = item.toolStatus ? ` (${item.toolStatus})` : "";
  switch (item.role) {
    case "user": return `User (mid-turn): ${head(item.text, FULL_MESSAGE)}`;
    case "assistant": return `Agent: ${head(item.text, FULL_MESSAGE)}`;
    case "tool": return `- Tool: ${line(item.text, TOOL_LINE)}${status}`;
    case "subagent": return `- Subagent: ${line(item.toolTitle ?? item.text, TOOL_LINE)}${status}`;
    case "system": return `- Note: ${line(item.text, TOOL_LINE)}`;
    default: return null;
  }
}

/**
 * One turn of a handoff brief. `full` keeps every message and tool call; otherwise only the prompt and reply.
 * Empty for voice turns and unsent messages, which were never part of the agent's work. A todo counts once it was sent.
 */
export function briefTurn(turn: TranscriptTurn, full: boolean): string {
  if (isHandoffTurn(turn)) return `--- ${turn.user.text} ---`;
  if (turn.user?.todo === "sent") return `User: ${head(turn.user.text, FULL_MESSAGE)}`;
  if (isVoiceTurn(turn) || isNoticeTurn(turn) || isUnsentTurn(turn)) return "";
  if (isShellTurn(turn)) {
    const output = turn.assistant?.text.trim() ?? "";
    const tail = output.length > SHELL_OUTPUT ? `…${output.slice(-SHELL_OUTPUT)}` : output;
    return [`The user ran: $ ${line(turn.user.text, TOOL_LINE)}`, tail && `Output:\n${tail}`].filter(Boolean).join("\n");
  }
  const message = full ? FULL_MESSAGE : SHORT_MESSAGE;
  const lines = [turn.user ? `User: ${head(turn.user.text, message)}` : "(The agent started this turn itself.)"];
  if (full) {
    for (const event of turn.events) {
      const text = eventLine(event);
      if (text) lines.push(text);
    }
  }
  if (turn.assistant) lines.push(`Agent: ${head(turn.assistant.text, message)}`);
  if (turn.status !== "complete") lines.push("(Stopped before it finished.)");
  return lines.join("\n");
}
