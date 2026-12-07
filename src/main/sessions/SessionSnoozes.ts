import { powerMonitor } from "electron";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { cleanSnoozePrompts } from "./cleanSnoozePrompts";
import { endSnoozes } from "./endSnoozes";
import { newSnoozeId } from "./newSnoozeId";
import { PullRequestSnoozePolls } from "./PullRequestSnoozePolls";
import { pullRequestWakePrompt } from "./pullRequestWakePrompt";
import { resolveSnoozeUntil } from "./resolveSnoozeUntil";
import { pinSessionInLists } from "../railLists/pinSessionInLists";
import { unpinSessionInLists } from "../railLists/unpinSessionInLists";
import type { ManagedSession } from "./ManagedSession";
import type { SessionPullRequests } from "./SessionPullRequests";
import type { SessionDeps } from "./SessionDeps";

/** How long a timed snooze waits between looks, so a changed clock or a missed timer still ends it. */
const TIME_RECHECK_MS = 60_000;

function sameTrigger(a: SessionSnooze, b: SessionSnooze): boolean {
  if (a.pullRequest && b.pullRequest) {
    return a.pullRequest.url === b.pullRequest.url && a.pullRequest.condition === b.pullRequest.condition;
  }
  return a.until !== undefined && a.until === b.until;
}

/**
 * A session's snoozes: any number of times and GitHub PR watches. Each ends on its own with its notice and prompt;
 * the session leaves Pinned while any is pending and wakes into Pinned when the last one ends.
 */
export class SessionSnoozes {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running = false;
  private pullRequestPollingReady = false;
  /** Counts each session's Pins, so a PR snooze set across one doesn't come back. */
  private cleared = new WeakMap<ManagedSession, number>();
  private readonly pullRequests = new PullRequestSnoozePolls(
    (session, snooze) => this.isPending(session, snooze),
    (session, snooze, label, result) => {
      const prompt = pullRequestWakePrompt(snooze.prompts, label, result);
      endSnoozes(this.deps, [{ session, snooze, end: { kind: "pullRequest", label, result }, prompt }]);
      this.check();
    },
    () => this.check(),
  );

  constructor(
    private readonly deps: SessionDeps,
    private readonly sessionPullRequests: SessionPullRequests,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    powerMonitor.on("resume", this.resume);
    this.check();
  }

  /** Restored PR watches can finish on the first poll. Wait for the desktop to be able to play the sound. */
  startPullRequestPolling(): void {
    if (this.pullRequestPollingReady) return;
    this.pullRequestPollingReady = true;
    this.check();
  }

  stop(): void {
    this.running = false;
    this.pullRequestPollingReady = false;
    powerMonitor.off("resume", this.resume);
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  /** Adds a timed snooze. A pending one for the same time takes the new prompts instead. */
  async snooze(sessionId: string, at: unknown, inMinutes?: number, prompts?: unknown): Promise<SessionSnooze> {
    const session = this.getSession(sessionId);
    const until = resolveSnoozeUntil(at, inMinutes).getTime();
    if (!Number.isFinite(until)) throw new Error("Choose a valid time to pin the session.");
    const wakePrompts = cleanSnoozePrompts(prompts, "time");
    const snooze = this.add(session, { id: newSnoozeId(), until, ...(wakePrompts && { prompts: wakePrompts }) });
    await this.save(sessionId);
    return snooze;
  }

  /**
   * Adds a snooze until the pull request's checks finish or it is approved. A pending one for the same PR and
   * condition takes the new prompts instead. A PR that has already finished ends the snooze at once.
   */
  async snoozeForPullRequest(
    sessionId: string, url: unknown, condition: PullRequestSnooze["condition"], prompts?: unknown, rememberUrl = true,
  ): Promise<SessionSnooze> {
    const pr = githubPullRequest(url);
    if (!pr) throw new Error("Enter a GitHub pull request URL.");
    const wakePrompts = cleanSnoozePrompts(prompts, condition);
    const session = this.getSession(sessionId);
    const pins = this.cleared.get(session);
    const watch = { url: pr.url, condition };
    const previousEdit = session.pullRequestEdits?.[pr.url];
    const ensureUnchanged = () => {
      if (session !== this.getSession(sessionId) || pins !== this.cleared.get(session)) {
        throw new Error("The session was pinned while setting the snooze. Snooze it again.");
      }
    };
    const status = await this.pullRequests.read(watch);
    ensureUnchanged();
    if (rememberUrl) {
      await this.sessionPullRequests.remember(session, pr.url, previousEdit);
      ensureUnchanged();
    }
    const snooze = this.add(session, { id: newSnoozeId(), pullRequest: watch, ...(wakePrompts && { prompts: wakePrompts }) });
    const ready = this.pullRequestPollingReady;
    this.pullRequests.track(snooze, ready);
    await this.save(sessionId);
    this.pullRequests.settle(session, snooze, status, ready);
    return snooze;
  }

  /** Cancels one snooze. Cancelling the last wakes the session into Pinned, as Pin does, without a notice. */
  cancel(sessionId: string, snoozeId: string): Promise<void> {
    const session = this.getSession(sessionId);
    const pending = session.snoozes ?? [];
    if (!pending.some((snooze) => snooze.id === snoozeId)) throw new Error("Snooze not found");
    const { state, persistence } = this.deps;
    const remaining = pending.filter((snooze) => snooze.id !== snoozeId);
    if (remaining.length) session.snoozes = remaining;
    else {
      this.clear(sessionId);
      state.railLists = pinSessionInLists(state.railLists, sessionId);
    }
    state.emitSessions();
    this.check();
    return persistence.persist();
  }

  /** Pin ends every pending snooze; the caller pins the session and saves. */
  clear(sessionId: string): void {
    const session = this.deps.state.sessions.get(sessionId);
    if (!session) return;
    delete session.snoozes;
    this.cleared.set(session, (this.cleared.get(session) ?? 0) + 1);
  }

  /** Each snooze replaces a pending one with the same trigger, keeping its id, so repeated calls don't pile up. */
  private add(session: ManagedSession, snooze: SessionSnooze): SessionSnooze {
    const pending = session.snoozes ?? [];
    const same = pending.find((other) => sameTrigger(other, snooze));
    const added = same ? { ...snooze, id: same.id } : snooze;
    session.snoozes = same ? pending.map((other) => (other === same ? added : other)) : [...pending, added];
    return added;
  }

  private getSession(sessionId: string): ManagedSession {
    const { state } = this.deps;
    const session = state.sessions.get(sessionId);
    if (!session) throw new Error("Session not found");
    return session;
  }

  /** Home keeps its place: its snoozes only send their notices and prompts. */
  private save(sessionId: string): Promise<void> {
    const { state, persistence } = this.deps;
    if (sessionId !== state.homeId) state.railLists = unpinSessionInLists(state.railLists, sessionId);
    state.emitSessions();
    this.check();
    return persistence.persist();
  }

  private isPending(session: ManagedSession, snooze: SessionSnooze): boolean {
    return this.running && this.pullRequestPollingReady && this.deps.state.sessions.get(session.id) === session &&
      !!session.snoozes?.includes(snooze);
  }

  private resume = (): void => this.check(true);

  private check = (resuming = false): void => {
    if (!this.running) return;
    const now = Date.now();
    let next = Infinity;
    const ended: Parameters<typeof endSnoozes>[1] = [];
    const requests = new Map();
    for (const session of this.deps.state.sessions.values()) {
      for (const snooze of session.snoozes ?? []) {
        const { until, pullRequest } = snooze;
        if (pullRequest) {
          if (!this.pullRequestPollingReady) continue;
          const force = resuming && pullRequest.condition === "approval";
          next = Math.min(next, this.pullRequests.poll(session, snooze, now, requests, force));
        } else if (until !== undefined) {
          if (until > now) next = Math.min(next, until, now + TIME_RECHECK_MS);
          else ended.push({ session, snooze, end: { kind: "time", until }, prompt: snooze.prompts?.prompt });
        }
      }
    }
    endSnoozes(this.deps, ended);
    clearTimeout(this.timer);
    this.timer = next === Infinity ? undefined : setTimeout(this.check, next - now);
  };
}
