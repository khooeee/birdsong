import { AGENT_LABELS } from "./agentLabels";
import { type AgentKind, isAgentKind } from "./agentKind";

const LABELS = new Set<string>(Object.values(AGENT_LABELS));

/** Folder text when a line is `directory (agent)`, otherwise null. */
function folderOf(line: string): string | null {
  const match = /^(.*) \(([^)]+)\)$/.exec(line);
  if (!match) return null;
  const current = match[2];
  return isAgentKind(current) || LABELS.has(current) ? match[1] : null;
}

/** When a title line ends with an agent, name the agent that is taking over. */
export function continueTitle(title: string, agent: AgentKind): string {
  const lines = title.split("\n");
  const folders = lines.map(folderOf);
  const last = folders.length - 1;
  const index = folders[last] !== null ? last : folders.findIndex((folder) => folder !== null);
  if (index < 0) return title;
  lines[index] = `${folders[index]} (${agent})`;
  return lines.join("\n");
}
