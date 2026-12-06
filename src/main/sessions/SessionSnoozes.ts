import { powerMonitor } from "electron";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import { announceSnoozeWake } from "./announceSnoozeWake";
import { cleanSnoozePrompts } from "./cleanSnoozePrompts";
import { pullRequestWakePrompt } from "./pullRequestWakePrompt";
import { readPullRequestApproval } from "./readPullRequestApproval";
import { readPullRequestChecks } from "./readPullRequestChecks";
import { resolveSnoozeUntil } from "./resolveSnoozeUntil";
import { snoozeEndedNotice } from "./snoozeEndedNotice";
import { pinSessionInLists } from "../railLists/pinSessionInLists";
import { unpinSessionInLists } from "../railLists/unpinSessionInLists";
import type { ManagedSession } from "./ManagedSession";
import type { SessionDeps } from "./SessionDeps";

const CHECK_POLL_MS = 60_000;
const APPROVAL_POLL_MS = 5 * 60_000;
const EMPTY_CHECK_GRACE_MS = 5 * CHECK_POLL_MS;
type Poll = { nextAt: number; inFlight?: boolean; empty?: { head: string; since: number } };
type Wake = { session: ManagedSession; notice: string; prompt?: string };

function readPullRequestStatus({ url, condition }: PullRequestSnooze) {
  return condition === "approval" ? readPullRequestApproval(url) : readPullRequestChecks(url);
}

type PullRequestStatus = Awaited<ReturnType<typeof readPullRequestStatus>>;

function pollInterval(watch: PullRequestSnooze): number {
  return watch.condition === "approval" ? APPROVAL_POLL_MS : CHECK_POLL_MS;
}

export class SessionSnoozes {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running = false;
  private pullRequestPollingReady = false;
  private polls = new WeakMap<PullRequestSnooze, Poll>();

  constructor(private readonly deps: SessionDeps) {}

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

  /** `prompts` (see cleanSnoozePrompts) replace any the session's snooze had. */
  async snooze(sessionId: string, at: unknown, inMinutes?: number, prompts?: unknown): Promise<number> {
    const session = this.getSession(sessionId);
    const until = resolveSnoozeUntil(at, inMinutes).getTime();
    if (!Number.isFinite(until)) throw new Error("Choose a valid time to pin the session.");
    const wakePrompts = cleanSnoozePrompts(prompts, "time");

    delete session.snoozedPullRequest;
    session.snoozedUntil = until;
    session.snoozePrompts = wakePrompts;
    await this.saveSnooze(sessionId);
    return until;
  }

  async snoozeForPullRequest(
    sessionId: string, url: unknown, condition: PullRequestSnooze["condition"], prompts?: unknown,
  ): Promise<void> {
    const pr = githubPullRequest(url);
    if (!pr) throw new Error("Enter a GitHub pull request URL.");
    const wakePrompts = cleanSnoozePrompts(prompts, condition);
    const session = this.getSession(sessionId);
    const { snoozedUntil, snoozedPullRequest } = session;
    const { state } = this.deps;
    const pinned = state.railLists.pinnedIds.includes(sessionId);
    const watch = { url: pr.url, condition };
    const status = await readPullRequestStatus(watch);
    if (session !== this.getSession(sessionId) || snoozedUntil !== session.snoozedUntil ||
        snoozedPullRequest !== session.snoozedPullRequest || pinned !== state.railLists.pinnedIds.includes(sessionId)) {
      throw new Error("The session's snooze or pin state changed. Open Snooze again.");
    }

    delete session.snoozedUntil;
    session.snoozedPullRequest = watch;
    session.snoozePrompts = wakePrompts;
    const ready = this.pullRequestPollingReady;
    const poll: Poll = { nextAt: ready ? Date.now() + pollInterval(watch) : 0 };
    this.polls.set(watch, poll);
    await this.saveSnooze(sessionId);
    if (ready && !poll.inFlight) this.observe(session, watch, poll, status);
  }

  private getSession(sessionId: string): ManagedSession {
    const { state } = this.deps;
    const session = state.sessions.get(sessionId);
    if (!session) throw new Error("Session not found");
    return session;
  }

  /** Home keeps its place: its snooze only sends the wake notice and prompt. */
  private saveSnooze(sessionId: string): Promise<void> {
    const { state, persistence } = this.deps;
    if (sessionId !== state.homeId) state.railLists = unpinSessionInLists(state.railLists, sessionId);
    state.emitSessions();
    this.check();
    return persistence.persist();
  }

  private resume = (): void => this.check(true);

  private check = (resuming = false): void => {
    if (!this.running) return;
    const now = Date.now();
    let next = Infinity;
    const wakes: Wake[] = [];
    const requests = new Map<string, Promise<PullRequestStatus>>();
    for (const session of this.deps.state.sessions.values()) {
      const until = session.snoozedUntil;
      const watch = session.snoozedPullRequest;
      if (watch) {
        if (this.pullRequestPollingReady) {
          const due = this.poll(session, watch, now, requests, resuming && watch.condition === "approval");
          next = Math.min(next, due);
        }
      } else if (until !== undefined) {
        if (until > now) next = Math.min(next, until, now + CHECK_POLL_MS);
        else {
          const notice = snoozeEndedNotice({ kind: "time", until }, new Date(now));
          wakes.push({ session, notice, prompt: session.snoozePrompts?.prompt });
        }
      }
    }
    this.wake(wakes);
    clearTimeout(this.timer);
    this.timer = next === Infinity ? undefined : setTimeout(this.check, next - now);
  };

  private poll(
    session: ManagedSession, watch: PullRequestSnooze, now: number,
    requests: Map<string, Promise<PullRequestStatus>>, force: boolean,
  ): number {
    const poll = this.polls.get(watch) ?? { nextAt: 0 };
    // A request started before sleep may return an outdated review decision.
    if (force) poll.nextAt = 0;
    if (poll.nextAt > now) return poll.nextAt;
    const interval = pollInterval(watch);
    if (poll.inFlight) return now + interval;
    const nextAt = now + interval;
    poll.nextAt = nextAt;
    poll.inFlight = true;
    this.polls.set(watch, poll);
    const key = `${watch.condition}:${watch.url}`;
    const request = requests.get(key) ?? readPullRequestStatus(watch);
    requests.set(key, request);
    void request.then((status) => {
      if (poll.nextAt === nextAt) this.observe(session, watch, poll, status);
    }).catch((error) => {
      delete poll.empty;
      console.warn("[snooze] Could not check pull request:", error);
    }).finally(() => {
      poll.inFlight = false;
      if (poll.nextAt <= Date.now()) this.check();
    });
    return nextAt;
  }

  private observe(session: ManagedSession, watch: PullRequestSnooze, poll: Poll, status: PullRequestStatus): void {
    if (!this.running || !this.pullRequestPollingReady || this.deps.state.sessions.get(session.id) !== session ||
        session.snoozedPullRequest !== watch) return;
    if (status.result === "empty") {
      const now = Date.now();
      if (poll.empty?.head !== status.head) poll.empty = { head: status.head, since: now };
      if (now - poll.empty.since < EMPTY_CHECK_GRACE_MS) return;
    } else {
      delete poll.empty;
      if (status.result === "pending") return;
    }

    const pr = githubPullRequest(watch.url);
    if (!pr) return;
    const notice = snoozeEndedNotice({ kind: "pullRequest", label: pr.label, result: status.result });
    this.wake([{ session, notice, prompt: pullRequestWakePrompt(session.snoozePrompts, pr.label, status.result) }]);
    this.check();
  }

  private wake(wakes: Wake[]): void {
    if (!wakes.length) return;
    const { state, persistence } = this.deps;
    for (const { session } of wakes) {
      delete session.snoozedUntil;
      delete session.snoozedPullRequest;
      delete session.snoozePrompts;
      state.railLists = pinSessionInLists(state.railLists, session.id);
    }
    state.emitSessions();
    void persistence.persist().catch((error) => console.warn("[snooze] Could not save ended snoozes:", error));
    for (const { session, notice, prompt } of wakes) {
      void announceSnoozeWake(this.deps, session.id, notice, prompt)
        .catch((error) => console.warn("[snooze] Could not add the snooze notice:", error));
    }
  }
}
