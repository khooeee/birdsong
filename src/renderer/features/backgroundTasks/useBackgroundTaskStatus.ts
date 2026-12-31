import { useEffect, useState } from "react";
import type { BackgroundTask } from "../../../shared/backgroundTask";
import { formatElapsed } from "./formatElapsed";

const STATES: Record<BackgroundTask["state"], string> = {
  running: "Running", completed: "Finished", failed: "Failed", stopped: "Stopped", expired: "Time limit reached",
};

/** "Running · 2m 14s", plus time left for monitors with a time limit. */
export function useBackgroundTaskStatus({ state, startedAt, endedAt, expiresAt }: BackgroundTask): string {
  const [now, setNow] = useState(Date.now);
  const running = endedAt === undefined;
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  const elapsed = `${STATES[state]} · ${formatElapsed((endedAt ?? now) - startedAt)}`;
  if (state !== "running" || expiresAt === undefined) return elapsed;
  return `${elapsed} · ${formatElapsed(expiresAt - now)} left`;
}
