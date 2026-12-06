import { useEffect } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import { agentKeybinding } from "../../../shared/keybindings/agentKeybinding";
import { matchesKeybinding } from "../shortcuts/desktopKeybindings";
import { listenForShortcutKey } from "../shortcuts/shortcutKeyListeners";

/**
 * Choose Agent shortcuts inside the New Session modal: each picks its agent when it is listed.
 * App-wide shortcuts on the same keys (Cmd/Ctrl+1 for Home) stand down while a modal is open.
 */
export function useAgentShortcuts(agents: readonly AgentKind[], onChoose: (agent: AgentKind) => void, disabled: boolean): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      const agent = agents.find((kind) => matchesKeybinding(event, agentKeybinding[kind]));
      if (!agent) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat && !disabled) onChoose(agent);
    };
    return listenForShortcutKey(onKey, true);
  }, [agents, onChoose, disabled]);
}
