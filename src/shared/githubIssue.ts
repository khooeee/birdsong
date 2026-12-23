/**
 * An issue link on github.com or a GitHub Enterprise server, normalized, with its `owner/repo#12` label; undefined for
 * anything else. This checks only the shape. Main's `githubHosts` knows whether `host` is a server `gh` is signed in to.
 */
export function githubIssue(value: unknown) {
  if (typeof value !== "string") return undefined;
  const match = /^https:\/\/([a-z\d.-]+)\/([\w-]+)\/([\w.-]+)\/issues\/([1-9]\d*)(?:[/?#][^\s]*)?$/i.exec(value.trim());
  if (!match) return undefined;
  const [, server, owner, repo, digits] = match;
  const host = server.toLowerCase();
  const number = Number(digits);
  if (!Number.isSafeInteger(number) || number > 2_147_483_647 || repo === "." || repo === "..") return undefined;
  const repository = `${owner.toLowerCase()}/${repo.toLowerCase()}`;
  const url = `https://${host}/${repository}/issues/${number}`;
  return { host, owner, repo, number, url, label: `${repository}#${number}` };
}
