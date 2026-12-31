import type { CronRunResult } from "../../shared/cronRunResult";
import { errorMessage } from "../../shared/errorMessage";
import type { Session } from "../../shared/session";
import { isFolder } from "../files/isFolder";
import type { SessionManager } from "../sessions/SessionManager";
import type { CronJob } from "./CronJob";
import { formatCronTitle } from "./formatCronTitle";

type Sessions = Pick<SessionManager, "createSession" | "enqueuePrompt" | "home">;

/**
 * Start a workflow or send a prompt in the background. Each new-session run is independent,
 * even if an earlier workflow is still running.
 */
export async function runCron(
  sessions: Sessions,
  job: CronJob,
  at: Date,
): Promise<CronRunResult> {
  let session: Session | undefined;
  try {
    session = job.target === "home" ? await sessions.home.ensure() : await startSession(sessions, job, at);
    if (job.target === "new" && session.status === "error") throw new Error(session.error ?? "session failed to start");
    // Session creation hands workflow input to the runner. Only plain prompts still need sending.
    if (!job.workflow) await sessions.enqueuePrompt(session.id, job.prompt);
    return { sessionId: session.id };
  } catch (error) {
    return { sessionId: session?.id, error: errorMessage(error) };
  }
}

async function startSession(sessions: Sessions, job: CronJob & { target: "new" }, at: Date): Promise<Session> {
  if (!(await isFolder(job.cwd))) throw new Error(`Folder not found: ${job.cwd}`);
  return sessions.createSession(
    {
      agent: job.agent,
      modelValue: job.modelValue,
      effortValue: job.effortValue,
      speedValue: job.speedValue,
      cwd: job.cwd,
      title: job.title === undefined ? job.workflow : formatCronTitle(job.title, at),
      workflow: job.workflow,
      prompt: job.workflow ? job.prompt : undefined,
      pin: job.pin,
      cron: true,
    },
    { view: null },
  );
}
