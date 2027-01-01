import type { Session } from "../../shared/session";
import type { BackgroundTasks } from "../acp/backgroundTasks/BackgroundTasks";
import type { SessionState } from "./SessionState";

/** Each session's background tasks. They outlive the agent process, so a finished one can still show its output. */
export class SessionBackgroundTasks {
  private readonly lists = new WeakMap<Session, BackgroundTasks>();

  constructor(private readonly state: SessionState) {}

  /** The session's agent reported a change, or finished tasks were cleared. */
  note(session: Session, tasks: BackgroundTasks): void {
    const listed = tasks.list();
    if (!listed.length && !session.backgroundTasks) return;
    if (listed.length) this.lists.set(session, tasks);
    else this.lists.delete(session);
    session.backgroundTasks = listed.length ? listed : undefined;
    this.state.emitSessions();
  }

  /** Drop the tracked list when the session switches to another agent. */
  reset(session: Session): void {
    this.lists.delete(session);
  }

  /** The end of a task's output; null when the task is no longer listed. */
  async output(sessionId: string, taskId: string): Promise<string | null> {
    return this.tasksOf(sessionId)?.output(taskId) ?? null;
  }

  /** Ask the agent to stop a task. False when it did not, such as when the task had already ended. */
  async stop(sessionId: string, taskId: string): Promise<boolean> {
    return this.tasksOf(sessionId)?.stop(taskId) ?? false;
  }

  /** Remove one finished task, or all of them when `taskId` is omitted. False when that task is still running. */
  clear(sessionId: string, taskId?: string): boolean {
    const tasks = this.tasksOf(sessionId);
    if (!tasks) return true;
    if (taskId !== undefined) return tasks.clear(taskId);
    tasks.clearFinished();
    return true;
  }

  private tasksOf(sessionId: string): BackgroundTasks | undefined {
    const session = this.state.sessions.get(sessionId);
    return session && this.lists.get(session);
  }
}
