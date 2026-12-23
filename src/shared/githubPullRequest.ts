/** A pull request link, on any server, as `githubIssue` reads issue links. */
export function githubPullRequest(value: unknown) {
  if (typeof value !== "string") return undefined;
  const match = /^https:\/\/([a-z\d.-]+)\/([\w-]+)\/([\w.-]+)\/pull\/([1-9]\d*)(?:[/?#][^\s]*)?$/i.exec(value.trim());
  if (!match) return undefined;
  const [, server, owner, repo, digits] = match;
  const host = server.toLowerCase();
  const number = Number(digits);
  if (!Number.isSafeInteger(number) || number > 2_147_483_647 || repo === "." || repo === "..") return undefined;
  const repository = `${owner.toLowerCase()}/${repo.toLowerCase()}`;
  const url = `https://${host}/${repository}/pull/${number}`;
  return { host, owner, repo, number, url, label: `${repository}#${number}` };
}
