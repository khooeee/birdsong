export function githubPullRequest(value: unknown) {
  if (typeof value !== "string") return undefined;
  const match = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)\/pull\/([1-9]\d*)(?:[/?#][^\s]*)?$/i.exec(value.trim());
  if (!match) return undefined;
  const [, owner, repo, digits] = match;
  const number = Number(digits);
  if (!Number.isSafeInteger(number) || number > 2_147_483_647 || repo === "." || repo === "..") return undefined;
  const repository = `${owner.toLowerCase()}/${repo.toLowerCase()}`;
  return { owner, repo, number, url: `https://github.com/${repository}/pull/${number}`, label: `${repository}#${number}` };
}
