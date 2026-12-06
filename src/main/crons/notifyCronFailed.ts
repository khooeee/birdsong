import type { BrowserWindow } from "electron";
import { cronLabel } from "../../shared/cronLabel";
import { revealSession } from "../lifecycle/revealSession";
import type { PushSender } from "../push/PushSender";
import { reminderToasts } from "../reminders/reminderToasts";
import { showNotification } from "../reminders/showNotification";
import type { SessionManager } from "../sessions/SessionManager";
import type { CronJob } from "./CronJob";
import { formatCronTitle } from "./formatCronTitle";

type Deps = {
  sessions: Pick<SessionManager, "setActiveTab">;
  push: Pick<PushSender, "send">;
  getWindow: () => BrowserWindow | null;
};

/**
 * Tell the user a cron run failed: a Mac notification (or an in-app toast where the OS refuses one) and a push
 * to every phone and tablet. Both open the session the run reached, if any.
 */
export function notifyCronFailed(
  job: CronJob,
  at: Date,
  failure: { error: string; sessionId?: string },
  { sessions, push, getWindow }: Deps,
): void {
  const label = cronLabel({ title: job.title && formatCronTitle(job.title, at), prompt: job.prompt });
  console.warn(`[crons] "${label}" failed: ${failure.error}`);
  const alert = {
    title: "Cron failed",
    subtitle: label,
    body: failure.error,
    onClick: () => revealSession(getWindow, sessions, failure.sessionId),
  };
  showNotification(alert, () => reminderToasts.show(alert));
  void push.send(async () => ({
    kind: "cron",
    alert: { title: `Cron failed: ${label}`, body: failure.error },
    sessionId: failure.sessionId,
  }));
}
