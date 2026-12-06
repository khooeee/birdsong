import type { AgentKind } from "../agentKind";
import type { KeybindingId } from "./keybindings";

/** The shortcut that picks each agent in the New Session modal. */
export const agentKeybinding: Record<AgentKind, KeybindingId> = {
  antigravity: "chooseAntigravity",
  claude: "chooseClaude",
  codex: "chooseCodex",
  copilot: "chooseCopilot",
  cursor: "chooseCursor",
  devin: "chooseDevin",
  kilo: "chooseKilo",
  vibe: "chooseVibe",
  muse: "chooseMuse",
  opencode: "chooseOpencode",
  pi: "choosePi",
};
