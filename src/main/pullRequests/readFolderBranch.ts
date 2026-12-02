import { getGithubRepoUrl } from "../git/getGithubRepoUrl";
import { runGit } from "../git/runGit";
import type { FolderBranch } from "./FolderBranch";

/** Used when the clone has no `origin/HEAD` to say which branch is the default. */
const DEFAULT_BRANCHES = new Set(["main", "master"]);

async function defaultBranch(folder: string): Promise<string | null> {
  try {
    const ref = (await runGit(folder, ["symbolic-ref", "-q", "--short", "refs/remotes/origin/HEAD"])).trim();
    return ref.replace(/^origin\//, "") || null;
  } catch {
    return null;
  }
}

/** The GitHub repo and feature branch checked out in a folder; null on a default branch, detached HEAD or no repo. */
export async function readFolderBranch(folder: string): Promise<FolderBranch | null> {
  try {
    const [sha, branch] = (await runGit(folder, ["rev-parse", "HEAD", "--abbrev-ref", "HEAD"])).trim().split("\n");
    if (!sha || !branch || branch === "HEAD") return null;
    const base = await defaultBranch(folder);
    if (base ? branch === base : DEFAULT_BRANCHES.has(branch)) return null;
    const repo = await getGithubRepoUrl(folder);
    if (!repo) return null;
    const [owner, name] = new URL(repo).pathname.slice(1).split("/");
    return owner && name ? { owner, name, branch, sha } : null;
  } catch {
    // Missing folder, not a repo, or no commits yet.
    return null;
  }
}
