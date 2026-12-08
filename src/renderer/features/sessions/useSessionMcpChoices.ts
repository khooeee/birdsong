import { useEffect, useState } from "react";
import type { SessionMcpChoices } from "../../../shared/sessionMcpChoices";

/** The MCP servers a new session can turn on or off, and the last choices; null until they load. */
export function useSessionMcpChoices(): SessionMcpChoices | null {
  const [choices, setChoices] = useState<SessionMcpChoices | null>(null);
  useEffect(() => {
    let live = true;
    void window.birdsong.getSessionMcpChoices().then(
      (loaded) => { if (live) setChoices(loaded); },
      () => undefined,
    );
    return () => { live = false; };
  }, []);
  return choices;
}
