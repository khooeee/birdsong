import { githubPullRequest } from "../../shared/githubPullRequest";
import { saveSessionMeta } from "../storage/sessionMeta";
import type { ManagedSession } from "./ManagedSession";
import type { SessionDeps } from "./SessionDeps";

export class SessionPullRequests {
  constructor(private readonly deps: SessionDeps) {}

  async list(sessionId: string): Promise<string[]> {
    return (await this.deps.hydration.ensure(sessionId))?.pullRequestUrls ?? [];
  }

  /** Keep a pasted URL independently of the transcript unless the user removed it in the meantime. */
  async remember(
    session: ManagedSession, url: string, previous: "added" | "removed" | undefined,
  ): Promise<void> {
    await saveSessionMeta(session, (current) => {
      if (current?.[url] !== previous || previous === "added") return current;
      const edits = { ...current };
      delete edits[url];
      return { ...edits, [url]: "added" };
    });
    this.publish(session.id);
  }

  async remove(sessionId: string, url: unknown): Promise<void> {
    const pr = githubPullRequest(url);
    if (!pr) throw new Error("Enter a GitHub pull request URL.");
    const session = this.deps.state.sessions.get(sessionId);
    if (!session) throw new Error("Session not found");

    await saveSessionMeta(session, (current) =>
      current?.[pr.url] === "removed" ? current : { ...current, [pr.url]: "removed" });
    this.publish(sessionId);
  }

  private publish(sessionId: string): void {
    const { state } = this.deps;
    if (state.refreshPullRequests(sessionId)) state.emitSessions();
  }
}
