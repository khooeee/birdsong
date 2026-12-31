import { useEffect, useState } from "react";
import type { BackgroundTask } from "../../../shared/backgroundTask";
import { formatElapsed } from "./formatElapsed";

const STATES: Record<BackgroundTask["state"], string> = {
  running: "Running", completed: "Finished", failed: "Failed", stopped: "Stopped",
};

/** "Running · 2m 14s", counting up while the task runs. */
export function useBackgroundTaskStatus({ state, startedAt, endedAt }: BackgroundTask): string {
  const [now, setNow] = useState(Date.now);
  const running = endedAt === undefined;
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  return `${STATES[state]} · ${formatElapsed((endedAt ?? now) - startedAt)}`;
}
