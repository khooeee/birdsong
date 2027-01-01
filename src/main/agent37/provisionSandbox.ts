import { dependencies } from "../../../package.json";
import { sandboxRepository } from "../../shared/sandboxRepository";
import { Agent37 } from "./Agent37";
import { sandboxKeys } from "./sandboxKeys";

const adapter = "@agentclientprotocol/claude-agent-acp";
const packages = `${adapter}@${dependencies[adapter]} ws@${dependencies.ws.replace(/^\^/, "")}`;
const install = `mkdir -p ~/.birdsong && cd ~/.birdsong && npm install --no-fund --no-audit --ignore-scripts ${packages}`;
const installGh = "apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends gh";
const configureGit = `gh auth setup-git --hostname github.com &&
  login=$(gh api user --jq .login) && test -n "$login" &&
  git config --global user.name "$login" &&
  git config --global user.email "$login@users.noreply.github.com"`;

export async function provisionSandbox(repository: string) {
  const repo = sandboxRepository(repository);
  if (!repo) throw new Error("Enter a GitHub repository as owner/repo.");
  const api = new Agent37(await sandboxKeys.read("api"));
  const github = await sandboxKeys.read("github");
  const id = await api.create(repo, await sandboxKeys.read("claude"), github);
  const run = async (command: string, problem: string, root = false) => {
    const result = await api.exec(id, command, false, root);
    // Never print command output, which may include credentials.
    if (result.exit_code !== 0) throw new Error(problem);
  };
  try {
    await run(install, "Could not install Birdsong’s Claude adapter in the sandbox.");
    if (github) {
      await run(installGh, "Could not install GitHub CLI in the sandbox.", true);
      await run(configureGit, "Check the sandbox GitHub token in Settings → Sandbox.");
    }
    await run(`GIT_TERMINAL_PROMPT=0 git clone https://github.com/${repo}.git ~/workspace`,
      `Could not clone ${repo}. Check the repository name and the sandbox token’s access.`);
    await api.keep(id);
    return { id, repo };
  } catch (error) {
    try {
      await api.remove(id);
    } catch {
      throw new Error(`Setup failed and cleanup wasn’t confirmed. Check sandbox ${id} in Agent 37.`);
    }
    throw error;
  }
}
