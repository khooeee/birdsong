import type { AgentKind } from "../../../shared/agentKind";
import type { TranscriptTurn } from "../../../shared/transcript";
import { turnMarkdown } from "./turnMarkdown";

/** Whole turns as one markdown document under an optional `# title`, with `---` between turns. */
export function turnsMarkdown(
  turns: TranscriptTurn[],
  { agent, title }: { agent: AgentKind; title?: string },
): string {
  const body = turns.map((turn) => turnMarkdown(turn, agent)).join("\n\n---\n\n");
  return `${title ? `# ${title}\n\n` : ""}${body}\n`;
}
