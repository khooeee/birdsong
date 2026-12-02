/** The GitHub repo and feature branch checked out in a working folder. */
export interface FolderBranch {
  owner: string;
  name: string;
  branch: string;
  /** Local HEAD, which a merged or closed pull request's head must match to count as this branch's. */
  sha: string;
}
