import type { AgentKind } from "../../../shared/agentKind";
import { isNoticeTurn } from "../../../shared/isNoticeTurn";
import type { TranscriptTurn } from "../../../shared/transcript";
import { turnMarkdown } from "./turnMarkdown";

/** Whole turns as one markdown document under an optional `# title`, with `---` between turns. Notices are left out. */
export function turnsMarkdown(
  turns: TranscriptTurn[],
  { agent, title }: { agent: AgentKind; title?: string },
): string {
  const body = turns
    .filter((turn) => !isNoticeTurn(turn))
    .map((turn) => turnMarkdown(turn, agent))
    .join("\n\n---\n\n");
  return `${title ? `# ${title}\n\n` : ""}${body}\n`;
}
