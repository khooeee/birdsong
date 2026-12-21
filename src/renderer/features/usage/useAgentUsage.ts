import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentKind } from "../../../shared/agentKind";
import type { AgentUsage } from "../../../shared/agentUsage";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { UsageAgent } from "../../../shared/usageAgent";
import { resetOutcomeMessage } from "./resetOutcomeMessage";

type UsageByAgent = Partial<Record<AgentKind, AgentUsage>>;
const REFRESH_MS = 60_000;

/** Keep the previous readings on screen until each agent's own CLI answers. */
export function useAgentUsage() {
  const [agents, setAgents] = useState<UsageAgent[] | null>(null);
  const [usage, setUsage] = useState<UsageByAgent>({});
  const [error, setError] = useState<string | null>(null);
  const [operation, setOperation] = useState<"read" | "reset" | null>("read");
  const nextRefresh = useRef(0);
  const resetting = useRef(false);
  const refresh = useCallback(() => setOperation((current) => current ?? "read"), []);

  useEffect(() => {
    if (operation !== null) return;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const remaining = nextRefresh.current - Date.now();
      if (remaining <= 0) refresh();
      else timer = window.setTimeout(schedule, remaining);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      document.removeEventListener("visibilitychange", schedule);
      window.clearTimeout(timer);
    };
  }, [operation, refresh]);

  useEffect(() => {
    if (operation !== "read") return;
    let stopped = false;
    nextRefresh.current = Date.now() + REFRESH_MS;
    const read = async ({ agent, name }: UsageAgent) => {
      const result = await window.birdsong.readAgentUsage(agent).catch((err) => ({
        agent, name, meters: [], notes: [], error: ipcErrorMessage(err),
      }));
      if (stopped) return;
      if (result) setUsage((prev) => ({ ...prev, [agent]: result }));
      else setAgents((prev) => prev?.filter((item) => item.agent !== agent) ?? null);
    };
    window.birdsong.usageAgents().then(async (list) => {
      if (stopped) return;
      setError(null);
      setAgents(list);
      await Promise.all(list.map(read));
    }).catch((err) => {
      if (!stopped) setError(ipcErrorMessage(err));
    }).finally(() => {
      if (!stopped) setOperation(null);
    });
    return () => { stopped = true; };
  }, [operation]);

  /** Spends one Codex reset, then re-reads that agent before allowing another refresh. */
  const consumeReset = useCallback(async (kind: AgentKind, creditId: string) => {
    if (operation !== null || resetting.current) return;
    resetting.current = true;
    setOperation("reset");
    const fail = (message: string) =>
      setUsage((prev) => (prev[kind] ? { ...prev, [kind]: { ...prev[kind], error: message } } : prev));
    try {
      const message = resetOutcomeMessage(await window.birdsong.consumeCodexResetCredit(creditId));
      if (message) {
        fail(message);
        return;
      }
      const fresh = await window.birdsong.readAgentUsage(kind);
      if (fresh) setUsage((prev) => ({ ...prev, [kind]: fresh }));
    } catch (err) {
      fail(ipcErrorMessage(err));
    } finally {
      resetting.current = false;
      setOperation(null);
    }
  }, [operation]);

  return { agents, usage, error, reading: operation === "read", busy: operation !== null, refresh, consumeReset };
}
