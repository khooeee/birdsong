import { sandboxProviderLabel } from "../../shared/sandboxProvider";
import type { Session } from "../../shared/session";
import type { IpcCaller } from "../ipc/IpcCaller";
import { openSandboxClient } from "./openSandboxClient";

// Check all local branches, including detached HEAD. A failed check is never a clean bill of health.
const check = `cd ~/workspace &&
  git status --porcelain &&
  git rev-list -1 HEAD --branches --not --remotes`;

/** Delete a closing session's sandbox, asking first once Claude has worked in it. False when the user keeps it. */
export async function deleteSandbox(session: Session, confirm?: IpcCaller["confirm"]) {
  const sandbox = session.sandbox;
  if (!sandbox || sandbox.deleted) return true;
  const label = sandboxProviderLabel(sandbox.provider);
  if (!session.agentSessionId || !sandbox.id) {
    // Claude never started, so there is no work to lose, and the session can set up a new sandbox when reopened.
    if (sandbox.id) await (await openSandboxClient(sandbox)).remove(sandbox.id);
    session.sandbox = { provider: sandbox.provider, repo: sandbox.repo, setup: "creating" };
    return true;
  }
  if (!confirm) throw new Error(`Close this session on the desktop to confirm deleting its ${label} sandbox.`);
  if (session.status === "running" || session.status === "connecting") {
    throw new Error("Stop Claude before deleting the sandbox.");
  }
  const api = await openSandboxClient(sandbox);
  const checkSignal = AbortSignal.timeout(15_000);
  const result = await Promise.resolve()
    .then(async () => {
      await api.wake?.(sandbox.id!, checkSignal);
      return api.exec(sandbox.id!, check, { signal: checkSignal });
    })
    .catch(() => null);
  const warning = result?.exitCode !== 0 ? "Birdsong couldn’t check for unpushed work."
    : result.stdout.trim() ? "There are uncommitted changes or unpushed commits."
    : "Git reported no uncommitted changes or unpushed commits.";
  const accepted = await confirm({
    type: "warning", message: `Delete the ${label} sandbox for ${sandbox.repo}?`,
    detail: `${warning} Closing permanently deletes all files in the sandbox. The transcript stays in History.`,
    action: "Delete Sandbox", defaultCancel: true,
  });
  if (!accepted) return false;
  await api.remove(sandbox.id);
  sandbox.deleted = true;
  session.agentSessionId = null;
  return true;
}
