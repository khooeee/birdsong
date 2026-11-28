import type { AgentKind } from "./agentKind";

/** The session name, with its folder and agent on the next line. */
export function folderTitle(cwd: string, name: string, agent?: AgentKind): string {
  const folder = cwd.split(/[\\/]/).filter(Boolean).pop();
  const place = agent ? `${folder || cwd} (${agent})` : folder;
  return [name.trim(), place].filter(Boolean).join("\n");
}
