import { errorMessage } from "../../shared/errorMessage";
import type { ManagedSession } from "./ManagedSession";
import type { SessionState } from "./SessionState";
import { clearUsageLimitResume } from "./clearUsageLimitResume";

/** Longest single wait, so sleep and clock changes are noticed within a minute. */
const MAX_WAIT_MS = 60_000;
/** Resume this long after the reported reset, so a resume the agent still refuses is not retried at once. */
const RESET_SLACK_MS = 60_000;
const RESUME_PROMPT = "The usage limit has reset. Continue where you left off.";

/**
 * Continues sessions whose turn a usage limit stopped, once the limit resets. The due time lives on
 * the session (`resumeAt`, persisted), so a resume that came due while the app was closed or the
 * computer slept runs late rather than never.
 */
export class UsageLimitResumer {
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(
    private readonly state: SessionState,
    private readonly prompt: (sessionId: string, text: string) => Promise<unknown>,
  ) {}

  start(): void {
    this.running = true;
    this.check();
  }

  stop(): void {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  /** Continue `session` once its limit resets at `resetAt` (epoch ms). */
  schedule(session: ManagedSession, resetAt: number, retryPrompt?: string): void {
    session.resumeAt = Math.max(resetAt, Date.now()) + RESET_SLACK_MS;
    session.resumePrompt = retryPrompt;
    this.state.emitSessions();
    this.check();
  }

  /** Drop a pending resume or Auto continue; returns whether there was one. */
  cancel(sessionId: string): boolean {
    const session = this.state.sessions.get(sessionId);
    if (!session || (session.resumeAt === undefined && !session.autoContinue)) return false;
    clearUsageLimitResume(session);
    this.state.emitSessions();
    return true;
  }

  /** Resume what is due, then wait for the next one. */
  private check = (): void => {
    if (!this.running) return;
    const now = Date.now();
    let nextDueMs = Infinity;
    for (const session of this.state.sessions.values()) {
      if (session.resumeAt === undefined) continue;
      if (session.resumeAt > now) {
        nextDueMs = Math.min(nextDueMs, session.resumeAt);
        continue;
      }
      const prompt = session.resumePrompt ?? RESUME_PROMPT;
      clearUsageLimitResume(session);
      void this.prompt(session.id, prompt).catch((error) => {
        console.warn(`[usage limit] resuming ${session.id} failed:`, errorMessage(error));
      });
    }
    if (this.timer) clearTimeout(this.timer);
    this.timer = nextDueMs === Infinity ? null : setTimeout(this.check, Math.min(MAX_WAIT_MS, nextDueMs - now));
  };
}
