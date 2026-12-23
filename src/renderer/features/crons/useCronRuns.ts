import { useState } from "react";
import type { CronInput } from "../../../shared/cronInput";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { CronRun } from "./CronRun";

/** Crons have no id. Leaving out `enabled` keeps a run's result on its card after Enable or Disable. */
const keyOf = (cron: CronInput) => JSON.stringify({ ...cron, enabled: undefined });

/** Runs crons from Settings and keeps each one's latest result until Settings closes or the cron is edited. */
export function useCronRuns() {
  const [runs, setRuns] = useState<Record<string, CronRun>>({});

  const start = async (cron: CronInput) => {
    const key = keyOf(cron);
    const set = (run: CronRun) => setRuns((current) => ({ ...current, [key]: run }));
    set({ starting: true });
    try {
      set(await window.birdsong.runCron(cron));
    } catch (err) {
      set({ error: ipcErrorMessage(err) });
    }
  };

  return { runOf: (cron: CronInput): CronRun | undefined => runs[keyOf(cron)], start };
}
