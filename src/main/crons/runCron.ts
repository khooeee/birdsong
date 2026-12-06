import * as fs from "node:fs/promises";
import { errorMessage } from "../../shared/errorMessage";
import type { Session } from "../../shared/session";
import type { SessionManager } from "../sessions/SessionManager";
import type { CronJob } from "./CronJob";
import { formatCronTitle } from "./formatCronTitle";

type Sessions = Pick<SessionManager, "createSession" | "enqueuePrompt" | "home">;

/**
 * Send one cron run's prompt: to the Home chat, started in the background if needed, or to a new background
 * session, pinned if the cron asks. Resolves with the session it reached and, when the run failed, why.
 */
export async function runCron(
  sessions: Sessions,
  job: CronJob,
  at: Date,
): Promise<{ sessionId?: string; error?: string }> {
  let session: Session | undefined;
  try {
    session = job.target === "home" ? await sessions.home.ensure() : await startSession(sessions, job, at);
    if (job.target === "new" && session.status === "error") throw new Error(session.error ?? "session failed to start");
    await sessions.enqueuePrompt(session.id, job.prompt);
    return { sessionId: session.id };
  } catch (error) {
    return { sessionId: session?.id, error: errorMessage(error) };
  }
}

async function startSession(sessions: Sessions, job: CronJob & { target: "new" }, at: Date): Promise<Session> {
  const stat = await fs.stat(job.cwd).catch(() => null);
  if (!stat?.isDirectory()) throw new Error(`Folder not found: ${job.cwd}`);
  return sessions.createSession(
    {
      agent: job.agent,
      cwd: job.cwd,
      title: job.title === undefined ? undefined : formatCronTitle(job.title, at),
      pin: job.pin,
      cron: true,
    },
    { focus: false },
  );
}
