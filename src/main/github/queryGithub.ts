import type { CliRun } from "../shellEnv/CliRun";
import { runCli } from "../shellEnv/runCli";
import { githubHosts } from "./githubHosts";

/** Runs a GraphQL query about a pull request or issue on its own server, signed in as the user by `gh`. */
export async function queryGithub(
  link: { host: string; owner: string; repo: string; number: number }, query: string, extraArgs: string[] = [],
): Promise<CliRun> {
  await githubHosts.require(link);
  return runCli("gh", [
    "api", "graphql", "--hostname", link.host,
    "-f", `query=${query}`, "-f", `owner=${link.owner}`, "-f", `repo=${link.repo}`, "-F", `number=${link.number}`,
    ...extraArgs,
  ], 15_000, { GH_PROMPT_DISABLED: "1" });
}
