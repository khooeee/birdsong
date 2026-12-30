import type { AgentKind } from "../../../shared/agentKind";
import type { TranscriptItem, TranscriptTurn } from "../../../shared/transcript";
import { stripCursorStreamNoise } from "../../../shared/cursorStreamNoise";
import { fencedCode } from "../../../shared/fencedCode";
import { isHandoffTurn } from "../../../shared/isHandoffTurn";
import { isShellTurn } from "../../../shared/isShellTurn";
import { isVoiceTurn } from "../../../shared/isVoiceTurn";

/** Roles written as-is; tool, system and shell output goes in a code fence. */
const UNFENCED_ROLES = new Set(["user", "assistant", "thought", "subagent", "voice"]);

/** One turn as markdown: each message under a `## Role · time` heading. */
export function turnMarkdown(turn: TranscriptTurn, agent: AgentKind): string {
  if (isHandoffTurn(turn)) return `_${turn.user.text}_`;
  const shell = isShellTurn(turn);
  const voice = isVoiceTurn(turn);
  const sections = turn.user ? [itemSection(turn.user, agent, shell ? "shell" : voice ? "voice" : "user")] : [];
  for (const item of turn.events) sections.push(itemSection(item, agent, item.role));
  if (turn.assistant) sections.push(itemSection(turn.assistant, agent, shell ? "output" : voice ? "voice reply" : "assistant"));
  else if (turn.status === "stopped") sections.push(`_${turn.user?.unsent ?? "Stopped"}_`);
  return sections.filter(Boolean).join("\n\n");
}

function itemSection(item: TranscriptItem, agent: AgentKind, label: string): string {
  const text = stripCursorStreamNoise(agent, item.text).trim();
  const task = item.subagentId ? item.toolTitle?.trim() : undefined;
  if (!text && !task) return "";
  const status = item.toolStatus ? ` (${item.toolStatus})` : "";
  const heading = `## ${label.charAt(0).toUpperCase()}${label.slice(1)}${status} · ${new Date(item.at).toLocaleString()}`;
  const body = !text ? "" : UNFENCED_ROLES.has(item.role) ? text : fencedCode(text);
  return [heading, body, task].filter(Boolean).join("\n\n");
}
