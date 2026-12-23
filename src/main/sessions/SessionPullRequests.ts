import { githubPullRequest } from "../../shared/githubPullRequest";
import { githubHosts } from "../github/githubHosts";
import { watchGithubHosts } from "../github/watchGithubHosts";
import { saveSessionMeta } from "../storage/sessionMeta";
import type { ManagedSession } from "./ManagedSession";
import type { SessionDeps } from "./SessionDeps";

type PullRequestEdit = NonNullable<ManagedSession["pullRequestEdits"]>[string] | undefined;

export class SessionPullRequests {
  constructor(private readonly deps: SessionDeps) {}

  start(): void {
    watchGithubHosts(this.deps.state);
  }

  async list(sessionId: string): Promise<string[]> {
    return (await this.deps.hydration.ensure(sessionId))?.pullRequestUrls ?? [];
  }

  async add(sessionId: string, url: unknown): Promise<void> {
    const { session, pr } = this.editTarget(sessionId, url);
    await githubHosts.require(pr);
    return this.addUrl(session, pr.url);
  }

  /** Keep a pasted URL independently of the transcript unless the user removed it in the meantime. */
  remember(session: ManagedSession, url: string, previous: PullRequestEdit): Promise<void> {
    return this.addUrl(session, url, (current) => current === previous);
  }

  async remove(sessionId: string, url: unknown): Promise<void> {
    const { session, pr } = this.editTarget(sessionId, url);
    await saveSessionMeta(session, (current) =>
      current?.[pr.url] === "removed" ? current : { ...current, [pr.url]: "removed" });
    this.publish(sessionId);
  }

  private async addUrl(session: ManagedSession, url: string, shouldAdd = (_current: PullRequestEdit) => true) {
    await saveSessionMeta(session, (current) => {
      const edit = current?.[url];
      if (edit === "added" || !shouldAdd(edit)) return current;
      const edits = { ...current };
      delete edits[url];
      return { ...edits, [url]: "added" };
    });
    this.publish(session.id);
  }

  private editTarget(sessionId: string, url: unknown) {
    const pr = githubPullRequest(url);
    if (!pr) throw new Error("Enter a GitHub pull request URL.");
    const session = this.deps.state.sessions.get(sessionId);
    if (!session) throw new Error("Session not found");
    return { session, pr };
  }

  private publish(sessionId: string): void {
    const { state } = this.deps;
    if (state.refreshPullRequests(sessionId)) state.emitSessions();
  }
}
