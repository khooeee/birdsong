import { dependencies } from "../../../package.json";
import type { Session } from "../../shared/session";
import { openSandboxClient } from "./openSandboxClient";
import { sandboxKeys } from "./sandboxKeys";

type Sandbox = NonNullable<Session["sandbox"]>;

const adapter = "@agentclientprotocol/claude-agent-acp";
const packages = `${adapter}@${dependencies[adapter]} ws@${dependencies.ws.replace(/^\^/, "")}`;
const install = `mkdir -p ~/.birdsong && cd ~/.birdsong && npm install --no-fund --no-audit --ignore-scripts ${packages}`;
const installGh = "apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends gh";
const configureGit = `gh auth setup-git --hostname github.com &&
  login=$(gh api user --jq .login) && test -n "$login" &&
  git config --global user.name "$login" &&
  git config --global user.email "$login@users.noreply.github.com"`;

/**
 * Create a session's sandbox, install Claude and clone the repository. `changed` reports each step. A setup that fails
 * or is stopped through `signal` deletes its sandbox; one cut short by quitting is deleted by the next setup or launch.
 */
export async function setUpSandbox(sandbox: Sandbox, signal: AbortSignal, changed: () => void): Promise<void> {
  const api = await openSandboxClient(sandbox, signal);
  const claude = await sandboxKeys.read("claude");
  const github = await sandboxKeys.read("github");
  const update = (patch: Partial<Sandbox>) => {
    if (signal.aborted) throw new Error("Session closed");
    Object.assign(sandbox, patch);
    changed();
  };
  update({ setup: "creating" });
  if (sandbox.id) {
    await api.remove(sandbox.id);
    update({ id: undefined });
  }
  // Stop doesn't cut creation short once posted: nothing could delete a sandbox whose id never arrived.
  const created = await api.create(sandbox.repo, claude, github, signal);
  const { id } = created;
  const run = async (command: string, problem: string, root = false) => {
    const result = await api.exec(id, command, { root, signal });
    // Never print command output, which may include credentials.
    if (result.exitCode !== 0) throw new Error(problem);
  };
  try {
    Object.assign(sandbox, { id, ...(created.api && { api: created.api }) });
    changed();
    if (signal.aborted) throw new Error("Session closed");
    await api.wake?.(id, signal);
    update({ setup: "installing" });
    await run(install, "Could not install Birdsong’s Claude adapter in the sandbox.");
    if (github) {
      if (api.installsGh) await run(installGh, "Could not install GitHub CLI in the sandbox.", true);
      await run(configureGit, "Check the sandbox GitHub token in Settings → Sandbox.");
    }
    update({ setup: "cloning" });
    await run(`GIT_TERMINAL_PROMPT=0 git clone https://github.com/${sandbox.repo}.git ~/workspace`,
      `Could not clone ${sandbox.repo}. Check the repository name and the sandbox token’s access.`);
    await api.keep(id);
    update({ setup: undefined });
  } catch (error) {
    // When this fails too, the id stays for the next try, and the provider deletes an unfinished sandbox by itself.
    const removed = await api.remove(id).then(() => true, () => false);
    if (removed && sandbox.id === id) Object.assign(sandbox, { id: undefined, setup: "creating" });
    changed();
    throw error;
  }
}
