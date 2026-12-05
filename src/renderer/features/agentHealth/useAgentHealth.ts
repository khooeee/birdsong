import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentHealth } from "../../../shared/agentHealth";
import { AGENT_KINDS, type AgentKind } from "../../../shared/agentKind";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { AgentUpdateNote } from "./AgentUpdateNote";

type ByAgent<T> = Partial<Record<AgentKind, T>>;

/**
 * Checks every agent's CLI when the window opens and on `refresh`, with no cache. Agents check in
 * parallel, so each row fills in as soon as its own CLI answers. One update runs at a time.
 */
export function useAgentHealth() {
  const [revision, setRevision] = useState(0);
  const [health, setHealth] = useState<ByAgent<AgentHealth>>({});
  const [notes, setNotes] = useState<ByAgent<AgentUpdateNote>>({});
  const [pending, setPending] = useState(0);
  const [updating, setUpdating] = useState<AgentKind | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    let stopped = false;
    setHealth({});
    setNotes({});
    setPending(AGENT_KINDS.length);
    for (const agent of AGENT_KINDS) {
      window.birdsong.readAgentHealth(agent).then(
        (result) => !stopped && setHealth((prev) => ({ ...prev, [agent]: result })),
        (err) => !stopped && setNotes((prev) => ({ ...prev, [agent]: { ok: false, message: ipcErrorMessage(err) } })),
      ).finally(() => !stopped && setPending((count) => count - 1));
    }
    return () => { stopped = true; };
  }, [revision]);

  /** Updates one agent's CLI, then shows its new health and how the update went. */
  const update = useCallback(async (agent: AgentKind) => {
    if (busy.current) return;
    busy.current = true;
    setUpdating(agent);
    setNotes(({ [agent]: _, ...rest }) => rest);
    try {
      const { ok, message, health: fresh } = await window.birdsong.updateAgentCli(agent);
      setHealth((prev) => ({ ...prev, [agent]: fresh }));
      setNotes((prev) => ({ ...prev, [agent]: { ok, message } }));
    } catch (err) {
      setNotes((prev) => ({ ...prev, [agent]: { ok: false, message: ipcErrorMessage(err) } }));
    } finally {
      busy.current = false;
      setUpdating(null);
    }
  }, []);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  return { health, notes, reading: pending > 0, updating, refresh, update };
}
