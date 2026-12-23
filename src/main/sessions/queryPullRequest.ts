import { githubPullRequest } from "../../shared/githubPullRequest";
import { queryGithub } from "../github/queryGithub";

export async function queryPullRequest<T>(url: string, query: string, extraArgs: string[] = []): Promise<T> {
  const pr = githubPullRequest(url);
  if (!pr) throw new Error("Enter a GitHub pull request URL.");
  const { code, stdout, stderr } = await queryGithub(pr, query, extraArgs);
  if (code !== 0) throw new Error(stderr.trim() || "GitHub could not load this pull request.");

  const response = JSON.parse(stdout) as { data?: { repository?: { pullRequest?: T } } };
  const pull = response.data?.repository?.pullRequest;
  if (!pull) throw new Error("GitHub could not find this pull request.");
  return pull;
}
