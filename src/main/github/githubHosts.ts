import { errorMessage } from "../../shared/errorMessage";
import { readGithubHosts } from "./readGithubHosts";

const GITHUB = "github.com";

/**
 * The servers whose pull request and issue links Birdsong follows: github.com and any GitHub Enterprise server `gh` is
 * signed in to. Other servers are never queried, since `gh` can send an enterprise token to whichever one it is given.
 */
class GithubHosts {
  private hosts: readonly string[] = [GITHUB];
  /** Called after the list changes. */
  onChange: (() => void) | undefined;

  list(): readonly string[] {
    return this.hosts;
  }

  /** Whether a parsed link is on one of these servers. */
  includes(link: { host: string } | undefined): boolean {
    return !!link && this.hosts.includes(link.host);
  }

  /** Reads the list again. A failed read keeps the last one. */
  async refresh(): Promise<void> {
    try {
      const hosts = [...new Set([GITHUB, ...(await readGithubHosts())])];
      if (hosts.join() === this.hosts.join()) return;
      this.hosts = hosts;
      this.onChange?.();
    } catch (error) {
      console.warn("[github] Could not read the servers gh is signed in to:", errorMessage(error));
    }
  }

  /** Throws, saying how to sign in, unless the link is on one of these servers. */
  async require(link: { host: string }): Promise<void> {
    if (this.includes(link)) return;
    await this.refresh();
    if (this.includes(link)) return;
    throw new Error(`GitHub CLI isn't signed in to ${link.host}. Run gh auth login --hostname ${link.host}, then try again.`);
  }
}

export const githubHosts = new GithubHosts();
