import { listenForShortcutKey } from "../shortcuts/shortcutKeyListeners";
import { useEffect, useState } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { Session } from "../../../shared/session";
import type { SessionFilter } from "../../../shared/tabNav/SessionFilter";
import { visibleTabOrder } from "../../../shared/tabNav/visibleTabOrder";
import { dialogOpen } from "../shortcuts/dialogOpen";
import { isMac } from "../shortcuts/isMac";
import { isTextEntry } from "../shortcuts/isTextEntry";
import { matchesKeybinding } from "../shortcuts/desktopKeybindings";
import { TabHistory } from "./TabHistory";

/**
 * Back/forward shortcuts and menu commands through previously selected tabs, skipping closed or filtered-out sessions.
 * Capture phase, so the Files editor never sees these keys (it would indent; Tab / Shift+Tab do that there).
 */
export function useTabHistory(
  pinned: Session[],
  unpinned: Session[],
  activeTabId: ActiveTabId,
  selectTab: (id: string) => void,
  disabled: boolean,
  filter: SessionFilter,
): void {
  const [history] = useState(() => new TabHistory());

  useEffect(() => {
    if (activeTabId) history.record(activeTabId);
  }, [history, activeTabId]);

  useEffect(() => {
    const go = (delta: 1 | -1) => {
      if (disabled) return;
      const id = history.step(delta, activeTabId, visibleTabOrder(pinned, unpinned, filter, activeTabId));
      if (id) selectTab(id);
    };
    const onKey = (event: KeyboardEvent) => {
      if (disabled || event.defaultPrevented || event.isComposing || dialogOpen()) return;
      const delta = matchesKeybinding(event, "sessionBack") ? -1 : matchesKeybinding(event, "sessionForward") ? 1 : 0;
      const caretMovement = isMac && event.metaKey && ["ArrowLeft", "ArrowRight"].includes(event.key);
      if (!delta || (caretMovement && isTextEntry(event.target))) return;
      event.preventDefault();
      event.stopPropagation();
      go(delta);
    };
    // Session menu clicks (see useMenuCommands).
    const back = () => go(-1);
    const forward = () => go(1);
    window.addEventListener("birdsong:session-back", back);
    window.addEventListener("birdsong:session-forward", forward);
    const stopListening = listenForShortcutKey(onKey, true);
    return () => {
      window.removeEventListener("birdsong:session-back", back);
      window.removeEventListener("birdsong:session-forward", forward);
      stopListening();
    };
  }, [history, pinned, unpinned, activeTabId, selectTab, disabled, filter]);
}
