import { powerMonitor } from "electron";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { cleanSnoozePrompt } from "./cleanSnoozePrompt";
import { endSnoozes } from "./endSnoozes";
import { newSnoozeId } from "./newSnoozeId";
import { PullRequestSnoozePolls } from "./PullRequestSnoozePolls";
import { pullRequestWakePrompt } from "./pullRequestWakePrompt";
import { resolveSnoozeUntil } from "./resolveSnoozeUntil";
import { SessionFinishWatches } from "./SessionFinishWatches";
import { sessionTitleLine } from "../../shared/sessionTitleLine";
import { sessionWakePrompt } from "./sessionWakePrompt";
import { pinSessionInLists } from "../railLists/pinSessionInLists";
import { prependUnpinnedInLists } from "../railLists/prependUnpinnedInLists";
import { unpinSessionInLists } from "../railLists/unpinSessionInLists";
import type { ManagedSession } from "./ManagedSession";
import type { SessionPullRequests } from "./SessionPullRequests";
import type { SessionDeps } from "./SessionDeps";
import type { SessionFinish } from "./SessionFinish";

type Ended = Parameters<typeof endSnoozes>[1][number];

/** How long a timed snooze waits between looks, so a changed clock or a missed timer still ends it. */
const TIME_RECHECK_MS = 60_000;

function sameTrigger(a: SessionSnooze, b: SessionSnooze): boolean {
  if (a.pullRequest && b.pullRequest) {
    return a.pullRequest.url === b.pullRequest.url && a.pullRequest.condition === b.pullRequest.condition;
  }
  if (a.afterSession && b.afterSession) return a.afterSession.sessionId === b.afterSession.sessionId;
  return a.until !== undefined && a.until === b.until;
}

/**
 * A session's snoozes: any number of times, GitHub PR watches and other sessions to finish. Each ends on its own with
 * its notice and prompt; the session leaves Pinned while any is pending and wakes into Pinned when the last one ends.
 */
export class SessionSnoozes {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running = false;
  /** Watches that can end at once wait for the desktop to be able to play the sound. */
  private watchesReady = false;
  private checkQueued = false;
  /** Counts each session's Pins, so a PR snooze set across one doesn't come back. */
  private cleared = new WeakMap<ManagedSession, number>();
  private readonly pullRequests = new PullRequestSnoozePolls(
    (session, snooze) => this.isPending(session, snooze),
    (session, snooze, label, result) => {
      const condition = snooze.pullRequest?.condition;
      const prompt = pullRequestWakePrompt(snooze.prompt, label, result, condition);
      endSnoozes(this.deps, [{ session, snooze, end: { kind: "pullRequest", label, result, condition }, prompt }]);
      this.check();
    },
    () => this.check(),
  );
  private readonly finishes: SessionFinishWatches;

  constructor(
    private readonly deps: SessionDeps,
    private readonly sessionPullRequests: SessionPullRequests,
  ) {
    this.finishes = new SessionFinishWatches(deps.state, () => this.queueCheck());
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    powerMonitor.on("resume", this.resume);
    this.finishes.start();
    this.check();
  }

  /**
   * Restored PR and session watches can finish on the first look. Wait for the desktop to be able to play the sound.
   */
  startWatches(): void {
    if (this.watchesReady) return;
    this.watchesReady = true;
    this.check();
  }

  stop(): void {
    this.running = false;
    this.watchesReady = false;
    powerMonitor.off("resume", this.resume);
    this.finishes.stop();
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  /** Adds a timed snooze. A pending one for the same time takes the new prompt instead. */
  async snooze(sessionId: string, at: unknown, inMinutes?: number, prompt?: unknown): Promise<SessionSnooze> {
    const session = this.getSession(sessionId);
    const until = resolveSnoozeUntil(at, inMinutes).getTime();
    if (!Number.isFinite(until)) throw new Error("Choose a valid time to pin the session.");
    const wakePrompt = cleanSnoozePrompt(prompt);
    const snooze = this.add(session, { id: newSnoozeId(), until, ...(wakePrompt && { prompt: wakePrompt }) });
    await this.save(sessionId);
    return snooze;
  }

  /**
   * Adds a snooze until the pull request's checks finish, it is approved, or it merges or closes. A pending one for
   * the same PR and condition takes the new prompt instead. A PR that has already finished ends the snooze at once.
   */
  async snoozeForPullRequest(
    sessionId: string, url: unknown, condition: PullRequestSnooze["condition"], prompt?: unknown, rememberUrl = true,
  ): Promise<SessionSnooze> {
    const pr = githubPullRequest(url);
    if (!pr) throw new Error("Enter a GitHub pull request URL.");
    const wakePrompt = cleanSnoozePrompt(prompt);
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
    const snooze = this.add(session, { id: newSnoozeId(), pullRequest: watch, ...(wakePrompt && { prompt: wakePrompt }) });
    const ready = this.watchesReady;
    this.pullRequests.track(snooze, ready);
    await this.save(sessionId);
    this.pullRequests.settle(session, snooze, status, ready);
    return snooze;
  }

  /**
   * Adds a snooze until another session finishes its work. A pending one on the same session takes the new prompt
   * instead. A session that is already done ends the snooze at once.
   */
  async snoozeAfterSession(sessionId: string, afterSessionId: unknown, prompt?: unknown): Promise<SessionSnooze> {
    if (typeof afterSessionId !== "string" || !afterSessionId) throw new Error("Choose a session to wait for.");
    if (afterSessionId === sessionId) throw new Error("A session can't wait for itself; choose another one.");
    const wakePrompt = cleanSnoozePrompt(prompt);
    const session = this.getSession(sessionId);
    const watched = this.deps.state.sessions.get(afterSessionId);
    if (!watched) throw new Error("The session to wait for was not found.");
    const afterSession = { sessionId: afterSessionId, title: sessionTitleLine(watched.title) };
    const snooze = this.add(session, { id: newSnoozeId(), afterSession, ...(wakePrompt && { prompt: wakePrompt }) });
    await this.save(sessionId);
    const finish = this.watchesReady ? this.finishes.read(snooze) : undefined;
    if (finish) endSnoozes(this.deps, [this.afterSessionEnded(session, snooze, finish)]);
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

  /** Ends every pending snooze without a notice and moves the session to the top of Recent, not Pinned. */
  cancelToRecent(sessionId: string): Promise<void> {
    const session = this.getSession(sessionId);
    if (!session.snoozes?.length || sessionId === this.deps.state.homeId) return Promise.resolve();
    this.clear(sessionId);
    const { state, persistence } = this.deps;
    state.railLists = prependUnpinnedInLists(state.railLists, sessionId);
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
    return this.running && this.watchesReady && this.deps.state.sessions.get(session.id) === session &&
      !!session.snoozes?.includes(snooze);
  }

  /** Names the watched session by its title now, unless it was closed. */
  private afterSessionEnded(session: ManagedSession, snooze: SessionSnooze, result: SessionFinish): Ended {
    const watched = this.deps.state.sessions.get(snooze.afterSession!.sessionId);
    const watch = { ...snooze.afterSession!, ...(watched && { title: sessionTitleLine(watched.title) }) };
    const prompt = sessionWakePrompt(snooze.prompt, watch, result);
    return { session, snooze, end: { kind: "session", title: watch.title, result }, prompt };
  }

  private resume = (): void => this.check(true);

  /** Session events arrive while a check is ending snoozes; run the next check after it instead of inside it. */
  private queueCheck(): void {
    if (this.checkQueued) return;
    this.checkQueued = true;
    queueMicrotask(() => {
      this.checkQueued = false;
      this.check();
    });
  }

  private check = (resuming = false): void => {
    if (!this.running) return;
    const now = Date.now();
    let next = Infinity;
    const ended: Ended[] = [];
    const requests = new Map();
    for (const session of this.deps.state.sessions.values()) {
      for (const snooze of session.snoozes ?? []) {
        const { until, pullRequest, afterSession } = snooze;
        if (afterSession) {
          if (!this.watchesReady) continue;
          const look = this.finishes.look(snooze, now);
          if ("nextAt" in look) next = Math.min(next, look.nextAt);
          else ended.push(this.afterSessionEnded(session, snooze, look.finish));
        } else if (pullRequest) {
          if (!this.watchesReady) continue;
          const force = resuming && pullRequest.condition === "approval";
          next = Math.min(next, this.pullRequests.poll(session, snooze, now, requests, force));
        } else if (until !== undefined) {
          if (until > now) next = Math.min(next, until, now + TIME_RECHECK_MS);
          else ended.push({ session, snooze, end: { kind: "time", until }, prompt: snooze.prompt });
        }
      }
    }
    endSnoozes(this.deps, ended);
    clearTimeout(this.timer);
    this.timer = next === Infinity ? undefined : setTimeout(this.check, next - now);
  };
}
