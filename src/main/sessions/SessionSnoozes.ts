import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";
import type { SessionSnooze } from "../../shared/sessionSnooze";
import { snoozeGroupName } from "../../shared/snoozeGroupName";
import { ChecksAndCommentsLoop } from "./ChecksAndCommentsLoop";
import { endSnoozes } from "./endSnoozes";
import { IssueSnoozePolls } from "./IssueSnoozePolls";
import { PullRequestSnoozePolls } from "./PullRequestSnoozePolls";
import { resolveSnoozeUntil } from "./resolveSnoozeUntil";
import { SessionFinishWatches } from "./SessionFinishWatches";
import { SnoozeChanges } from "./SnoozeChanges";
import { sessionTitleLine } from "../../shared/sessionTitleLine";
import { pinSessionInLists } from "../railLists/pinSessionInLists";
import { prependUnpinnedInLists } from "../railLists/prependUnpinnedInLists";
import { unpinSessionInLists } from "../railLists/unpinSessionInLists";
import { currentPlatform } from "../platform/currentPlatform";
import type { ManagedSession } from "./ManagedSession";
import type { SessionPullRequests } from "./SessionPullRequests";
import type { SessionDeps } from "./SessionDeps";
import type { SnoozeEnd } from "./snoozeEndedNotice";

type Ended = Parameters<typeof endSnoozes>[1][number];
type AfterSession = Extract<SessionSnooze, { kind: "session" }>;

/** How long a timed snooze waits between looks, so a changed clock or a missed timer still ends it. */
const TIME_RECHECK_MS = 60_000;

/**
 * Each session's snooze. Snoozing again replaces it. The session leaves Pinned while it is pending and wakes into
 * Pinned, with its notice, when it ends.
 */
export class SessionSnoozes {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running = false;
  private stopWaking: (() => void) | undefined;
  /** Watches that can end at once wait for the desktop to be able to play the sound. */
  private watchesReady = false;
  private checkQueued = false;
  private readonly snoozeChanges = new SnoozeChanges();
  private readonly pullRequests = new PullRequestSnoozePolls(
    // A reply that arrives after a fix round started is out of date.
    (session, snooze) => this.isPending(session, snooze) && !(snooze.kind === "pullRequest" && snooze.fixing),
    (session, snooze, label, status) => {
      if (snooze.condition === "checksAndComments") return this.loop.checksFinished(session, snooze, label, status);
      this.end(session, snooze, { kind: "pullRequest", label, result: status.result, condition: snooze.condition });
    },
    () => this.check(),
  );
  private readonly issues = new IssueSnoozePolls(
    (session, snooze) => this.isPending(session, snooze),
    (session, snooze, changes) => this.end(session, snooze, { kind: "issue", url: snooze.url, changes }),
    () => this.check(),
  );
  private readonly finishes: SessionFinishWatches;
  private readonly loop: ChecksAndCommentsLoop;

  constructor(
    private readonly deps: SessionDeps,
    private readonly sessionPullRequests: SessionPullRequests,
    /** What carries on a workflow that waited on a snooze. */
    private readonly workflow: Parameters<typeof endSnoozes>[2],
  ) {
    this.finishes = new SessionFinishWatches(deps.state, () => this.queueCheck());
    this.loop = new ChecksAndCommentsLoop(deps, this.finishes, {
      isPending: (session, snooze) => this.isPending(session, snooze),
      end: (session, snooze, end) => this.end(session, snooze, end),
      watchChecks: (snooze) => this.pullRequests.track(snooze, this.watchesReady),
      recheck: () => this.queueCheck(),
    });
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.stopWaking = currentPlatform.get().onWake(this.resume);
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
    this.stopWaking?.();
    this.finishes.stop();
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  /** Snoozes until a time, replacing any snooze the session has. */
  async snooze(sessionId: string, at: unknown, inMinutes?: number): Promise<SessionSnooze> {
    const session = this.getSession(sessionId);
    const until = resolveSnoozeUntil(at, inMinutes).getTime();
    if (!Number.isFinite(until)) throw new Error("Choose a valid time to pin the session.");
    const snooze: SessionSnooze = { kind: "time", until };
    session.snooze = snooze;
    await this.save(sessionId);
    return snooze;
  }

  /**
   * Snoozes until the pull request's checks finish, it is approved, or it merges or closes, replacing any snooze the
   * session has. A PR that has already finished ends the snooze at once.
   */
  async snoozeForPullRequest(
    sessionId: string, url: unknown, condition: PullRequestSnooze["condition"], rememberUrl = true,
  ): Promise<SessionSnooze> {
    const pr = githubPullRequest(url);
    if (!pr) throw new Error("Enter a GitHub pull request URL.");
    const session = this.getSession(sessionId);
    const ensureUnchanged = this.snoozeChanges.guard(session, () => this.getSession(sessionId));
    const snooze = { kind: "pullRequest", url: pr.url, condition } as const;
    const previousEdit = session.pullRequestEdits?.[pr.url];
    const status = await this.pullRequests.read(snooze);
    ensureUnchanged();
    if (rememberUrl) {
      await this.sessionPullRequests.remember(session, pr.url, previousEdit);
      ensureUnchanged();
    }
    session.snooze = snooze;
    const ready = this.watchesReady;
    this.pullRequests.track(snooze, ready);
    await this.save(sessionId);
    this.pullRequests.settle(session, snooze, status, ready);
    return snooze;
  }

  /** Snoozes until anything changes on the GitHub issue, replacing any snooze the session has. */
  async snoozeForIssue(sessionId: string, url: unknown): Promise<SessionSnooze> {
    const session = this.getSession(sessionId);
    const snooze = await this.issues.start(url, this.snoozeChanges.guard(session, () => this.getSession(sessionId)));
    session.snooze = snooze;
    await this.save(sessionId);
    return snooze;
  }

  /**
   * Snoozes until another session finishes its work, replacing any snooze the session has. A session that is already
   * done ends the snooze at once.
   */
  async snoozeAfterSession(sessionId: string, afterSessionId: unknown): Promise<SessionSnooze> {
    if (typeof afterSessionId !== "string" || !afterSessionId) throw new Error("Choose a session to wait for.");
    if (afterSessionId === sessionId) throw new Error("A session can't wait for itself; choose another one.");
    const session = this.getSession(sessionId);
    const watched = this.deps.state.sessions.get(afterSessionId);
    if (!watched) throw new Error("The session to wait for was not found.");
    const title = sessionTitleLine(watched.title);
    const snooze: AfterSession = { kind: "session", sessionId: afterSessionId, title };
    session.snooze = snooze;
    await this.save(sessionId);
    const finish = this.watchesReady ? this.finishes.read(afterSessionId) : undefined;
    if (finish) void endSnoozes(this.deps, [{ session, snooze, end: this.finishes.end(snooze, finish) }], this.workflow);
    return snooze;
  }

  async snoozeInGroup(sessionId: string, name: unknown): Promise<SessionSnooze> {
    const group = snoozeGroupName(name);
    if (!group) throw new Error("Enter a snooze group name.");
    const session = this.getSession(sessionId);
    const snooze: SessionSnooze = { kind: "manual", group };
    this.snoozeChanges.note(session);
    session.snooze = snooze;
    await this.save(sessionId);
    return snooze;
  }

  async wakeGroup(name: unknown): Promise<string[]> {
    const group = snoozeGroupName(name);
    if (!group) throw new Error("Enter a snooze group name.");
    const ended: Ended[] = [];
    for (const session of this.deps.state.sessions.values()) {
      const { snooze } = session;
      if (snooze?.kind !== "manual" || snooze.group !== group) continue;
      this.snoozeChanges.note(session);
      ended.push({ session, snooze, end: { kind: "manual", group } });
    }
    await endSnoozes(this.deps, ended, this.workflow);
    return ended.map(({ session }) => session.id);
  }

  /** Cancels the snooze without a notice and wakes the session into Pinned, as Pin does. */
  cancel(sessionId: string): Promise<void> {
    if (!this.getSession(sessionId).snooze) throw new Error("The session isn't snoozed.");
    return this.unsnooze(sessionId, pinSessionInLists);
  }

  /**
   * Cancels the snooze without a notice and moves the session to the top of Recent, not Pinned. Only Ctrl+D does this,
   * when the user is done with the session, so its agent stops once it has no work left.
   */
  cancelToRecent(sessionId: string): Promise<void> {
    if (!this.getSession(sessionId).snooze || sessionId === this.deps.state.homeId) return Promise.resolve();
    this.deps.state.idleAgents.release(sessionId);
    return this.unsnooze(sessionId, prependUnpinnedInLists);
  }

  private unsnooze(sessionId: string, place: typeof pinSessionInLists): Promise<void> {
    const { state, persistence } = this.deps;
    this.clear(sessionId);
    state.railLists = place(state.railLists, sessionId);
    state.emitSessions();
    this.check();
    return persistence.persist();
  }

  /** Pin ends the snooze; the caller pins the session and saves. */
  clear(sessionId: string): void {
    const session = this.deps.state.sessions.get(sessionId);
    if (!session) return;
    delete session.snooze;
    this.snoozeChanges.note(session);
  }

  private getSession(sessionId: string): ManagedSession {
    const { state } = this.deps;
    const session = state.sessions.get(sessionId);
    if (!session) throw new Error("Session not found");
    return session;
  }

  /** Home keeps its place: its snooze only sends its notice. */
  private save(sessionId: string): Promise<void> {
    const { state, persistence } = this.deps;
    if (sessionId !== state.homeId) state.railLists = unpinSessionInLists(state.railLists, sessionId);
    state.emitSessions();
    this.check();
    return persistence.persist();
  }

  private isPending(session: ManagedSession, snooze: SessionSnooze): boolean {
    return this.running && this.watchesReady && this.deps.state.sessions.get(session.id) === session &&
      session.snooze === snooze;
  }

  private end(session: ManagedSession, snooze: SessionSnooze, end: SnoozeEnd): void {
    void endSnoozes(this.deps, [{ session, snooze, end }], this.workflow);
    this.check();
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
    const issueRequests = new Map();
    for (const session of this.deps.state.sessions.values()) {
      const { snooze } = session;
      if (!snooze || snooze.kind === "manual") continue;
      if (snooze.kind === "session") {
        if (!this.watchesReady) continue;
        const look = this.finishes.look(snooze, snooze.sessionId, now);
        if ("nextAt" in look) next = Math.min(next, look.nextAt);
        else ended.push({ session, snooze, end: this.finishes.end(snooze, look.finish) });
      } else if (snooze.kind === "pullRequest") {
        if (!this.watchesReady) continue;
        if (snooze.fixing) {
          const look = this.loop.look(session, snooze, now);
          if ("end" in look) ended.push({ session, snooze, end: look.end });
          else next = Math.min(next, look.nextAt);
          continue;
        }
        const force = resuming && snooze.condition === "approval";
        next = Math.min(next, this.pullRequests.poll(session, snooze, now, requests, force));
      } else if (snooze.kind === "issue") {
        if (this.watchesReady) next = Math.min(next, this.issues.poll(session, snooze, now, issueRequests));
      } else if (snooze.until > now) {
        next = Math.min(next, snooze.until, now + TIME_RECHECK_MS);
      } else {
        ended.push({ session, snooze, end: { kind: "time", until: snooze.until } });
      }
    }
    void endSnoozes(this.deps, ended, this.workflow);
    clearTimeout(this.timer);
    this.timer = next === Infinity ? undefined : setTimeout(this.check, next - now);
  };
}
