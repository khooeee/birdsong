import { Menu, type BrowserWindow, type MenuItemConstructorOptions } from "electron";
import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";

/** Pop a menu of `agents` alphabetically; resolves with the pick, or null when dismissed. */
export function showAgentMenu(win: BrowserWindow | null, agents: AgentKind[]): Promise<AgentKind | null> {
  if (!win || win.isDestroyed()) return Promise.resolve(null);
  let resolve: (agent: AgentKind | null) => void = () => undefined;
  const picked = new Promise<AgentKind | null>((done) => { resolve = done; });
  const sorted = [...agents].sort((a, b) => AGENT_LABELS[a].localeCompare(AGENT_LABELS[b]));
  const items: MenuItemConstructorOptions[] = sorted.length
    ? sorted.map((agent) => ({ label: AGENT_LABELS[agent], click: () => resolve(agent) }))
    : [{ label: "No other agents installed", enabled: false }];
  // Electron runs a picked item's click before the close callback, so a pick is never resolved as null.
  Menu.buildFromTemplate(items).popup({ window: win, callback: () => resolve(null) });
  return picked;
}
