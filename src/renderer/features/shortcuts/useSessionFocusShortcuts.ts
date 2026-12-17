import { useEffect, useState } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import { listenForWindowEvents } from "./listenForWindowEvents";

/** Prompt focus via `birdsong:focus-prompt` (Cmd/Ctrl+I). */
export function useSessionFocusShortcuts(activeSessionId: ActiveTabId, blocked: boolean): number {
  const [promptFocus, setPromptFocus] = useState(0);
  const sessionUi = activeSessionId !== null && !blocked;

  useEffect(() => {
    const run = () => {
      if (!sessionUi) return;
      setPromptFocus((n) => n + 1);
    };
    return listenForWindowEvents({ "birdsong:focus-prompt": run });
  }, [sessionUi]);

  return promptFocus;
}
