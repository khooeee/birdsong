import type { Session } from "../../shared/session";
import { errorMessage } from "../../shared/errorMessage";
import { branchPullRequest } from "./branchPullRequest";
import type { FetchedPullRequest } from "./FetchedPullRequest";
import type { FolderBranch } from "./FolderBranch";
import { isPullRequestDone } from "./isPullRequestDone";
import { lookUpPullRequests } from "./lookUpPullRequests";
import { nextSessionPullRequests } from "./nextSessionPullRequests";
import { planPullRequestLookups } from "./planPullRequestLookups";
import { pullRequestsJustFinished } from "./pullRequestsJustFinished";
import { readFolderBranches } from "./readFolderBranches";
import { sessionFolders } from "./sessionFolders";
import { titlePullRequestUrls } from "./titlePullRequestUrls";

/** How often open pull requests are checked for CI and merge changes. */
const POLL_MS = 60_000;

interface Host {
  /** Sessions in the rail. */
  sessions(): Session[];
  session(id: string): Session | undefined;
  isPinned(id: string): boolean;
  unpin(id: string): void;
  /** Persist and broadcast a session whose pull requests changed. */
  save(session: Session): void;
}

/**
 * Links sessions to GitHub pull requests through `gh`, from URLs in their titles and the branches
 * checked out in their folders, and keeps each one's state and CI status current. When the last open
 * one is merged or closed, the session is unpinned. Refreshes run one at a time.
 */
export class PullRequestTracker {
  private timer: NodeJS.Timeout | null = null;
  private queue: Promise<void> = Promise.resolve();
  private running = false;
  private lastError = "";

  constructor(private readonly host: Host) {}

  start(): void {
    this.running = true;
    this.discover(this.host.sessions().map((session) => session.id));
    this.schedulePoll();
  }

  stop(): void {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  /** Look for new pull requests in these sessions' titles and branches, and refresh linked ones. */
  discover(sessionIds: string[]): void {
    if (this.running) this.enqueue(sessionIds, true);
  }

  private schedulePoll(): void {
    this.timer = setTimeout(() => {
      this.timer = null;
      if (!this.running) return;
      const open = this.host.sessions().filter((session) => session.pullRequests?.some((pr) => !isPullRequestDone(pr)));
      if (open.length > 0) this.enqueue(open.map((session) => session.id), false);
      void this.queue.then(() => {
        if (this.running) this.schedulePoll();
      });
    }, POLL_MS);
  }

  private enqueue(sessionIds: string[], readBranches: boolean): void {
    this.queue = this.queue
      .then(() => this.refresh(sessionIds, readBranches))
      .then(() => {
        this.lastError = "";
      })
      .catch((error) => {
        const message = errorMessage(error);
        if (message !== this.lastError) console.warn("[pull requests]", message);
        this.lastError = message;
      });
  }

  private async refresh(sessionIds: string[], readBranches: boolean): Promise<void> {
    const sessions = sessionIds.flatMap((id) => this.host.session(id) ?? []);
    const branches = readBranches
      ? await readFolderBranches(sessions.flatMap(sessionFolders))
      : new Map<string, FolderBranch>();
    const plan = planPullRequestLookups(sessions, branches);
    if (plan.lookups.length === 0) return;
    const answers = await lookUpPullRequests(plan.lookups);
    const fetched = new Map<string, FetchedPullRequest>();
    for (const [url, index] of plan.byUrl) if (answers[index][0]) fetched.set(url, answers[index][0]);
    for (const session of sessions) {
      if (this.host.session(session.id) !== session) continue;
      const branchPrs = sessionFolders(session).flatMap((folder) => {
        const branch = branches.get(folder);
        const index = plan.byFolder.get(folder);
        return branch && index !== undefined ? branchPullRequest(branch, answers[index]) ?? [] : [];
      });
      this.apply(session, nextSessionPullRequests({
        previous: session.pullRequests ?? [],
        titleUrls: titlePullRequestUrls(session.title),
        fetched,
        branchPrs,
      }));
    }
  }

  private apply(session: Session, next: NonNullable<Session["pullRequests"]>): void {
    const previous = session.pullRequests ?? [];
    if (JSON.stringify(previous) === JSON.stringify(next)) return;
    session.pullRequests = next.length > 0 ? next : undefined;
    this.host.save(session);
    if (pullRequestsJustFinished(previous, next) && this.host.isPinned(session.id)) this.host.unpin(session.id);
  }
}
