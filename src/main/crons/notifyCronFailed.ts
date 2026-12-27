import { cronLabel } from "../../shared/cronLabel";
import { revealSession } from "../lifecycle/revealSession";
import type { PushSender } from "../push/PushSender";
import { showDesktopAlert } from "../notifications/showDesktopAlert";
import type { SessionManager } from "../sessions/SessionManager";
import type { OwnWindow } from "../windows/OwnWindow";
import type { CronJob } from "./CronJob";
import { formatCronTitle } from "./formatCronTitle";

type Deps = {
  sessions: Pick<SessionManager, "setActiveTab">;
  push: Pick<PushSender, "send">;
  ownWindow: OwnWindow;
};

/**
 * Tell the user a cron run failed: a Mac notification (or an in-app toast where the OS refuses one) and a push
 * to every phone and tablet. Both open the session the run reached, if any.
 */
export function notifyCronFailed(
  job: CronJob,
  at: Date,
  failure: { error: string; sessionId?: string },
  { sessions, push, ownWindow }: Deps,
): void {
  const label = cronLabel({ ...job, title: job.title && formatCronTitle(job.title, at) });
  console.warn(`[crons] "${label}" failed: ${failure.error}`);
  showDesktopAlert({
    title: "Cron failed",
    subtitle: label,
    body: failure.error,
    onClick: () => revealSession(ownWindow, sessions, failure.sessionId),
  });
  void push.send(async () => ({
    kind: "cron",
    alert: { title: `Cron failed: ${label}`, body: failure.error },
    sessionId: failure.sessionId,
  }));
}
