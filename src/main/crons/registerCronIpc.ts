import type { CronInput } from "../../shared/cronInput";
import type { HostIpc } from "../ipc/HostIpc";
import type { SessionManager } from "../sessions/SessionManager";
import { cronsPath } from "../storage/userDataPaths";
import { CronsStore } from "./CronsStore";
import { parseCron } from "./parseCron";
import { runCron } from "./runCron";

/** Settings → Crons: the saved list, and Run now. */
export function registerCronIpc(ipc: HostIpc, sessions: SessionManager): void {
  const store = new CronsStore(cronsPath());
  ipc.handle("crons:get", () => store.read());
  ipc.handle("crons:save", (_e, crons: CronInput[], revision: string) => store.save(crons, revision));
  // Settings shows a failure itself, so unlike a scheduled run it sends no alerts.
  ipc.handle("crons:run", (_e, cron: CronInput) => runCron(sessions, parseCron(cron), new Date()));
}
