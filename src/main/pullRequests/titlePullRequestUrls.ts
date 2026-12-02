const PR_URL = /https?:\/\/github\.com\/([a-z\d][a-z\d-]*)\/([a-z\d_.-]+)\/pull\/(\d+)/gi;

/** GitHub pull request URLs in a session title, in canonical form (no `/files`, query or fragment). */
export function titlePullRequestUrls(title: string): string[] {
  const urls = [...title.matchAll(PR_URL)].map(([, owner, repo, number]) =>
    `https://github.com/${owner}/${repo.replace(/\.git$/i, "")}/pull/${Number(number)}`);
  return [...new Set(urls)];
}
