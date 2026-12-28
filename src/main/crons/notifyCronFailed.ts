import { cronLabel } from "../../shared/cronLabel";
import type { EngineAlert } from "../notifications/EngineAlert";
import type { PushSender } from "../push/PushSender";
import type { CronJob } from "./CronJob";
import { formatCronTitle } from "./formatCronTitle";

type Deps = {
  push: Pick<PushSender, "send">;
  showAlert?: (alert: EngineAlert) => void;
};

/**
 * Tell the user a cron run failed: on this computer and with a push to every phone and tablet. Both open the session
 * the run reached, if any.
 */
export function notifyCronFailed(
  job: CronJob,
  at: Date,
  { error, sessionId }: { error: string; sessionId?: string },
  { push, showAlert }: Deps,
): void {
  const label = cronLabel({ ...job, title: job.title && formatCronTitle(job.title, at) });
  console.warn(`[crons] "${label}" failed: ${error}`);
  showAlert?.({ title: "Cron failed", subtitle: label, body: error, sessionId });
  void push.send(async () => ({
    kind: "cron",
    alert: { title: `Cron failed: ${label}`, body: error },
    sessionId,
  }));
}
