import type { Session } from "../../shared/session";
import type { IpcCaller } from "../ipc/IpcCaller";
import { Agent37 } from "./Agent37";
import { sandboxKeys } from "./sandboxKeys";

// Check all local branches, including detached HEAD. A failed check is never a clean bill of health.
const check = `cd ~/workspace &&
  git status --porcelain &&
  git rev-list -1 HEAD --branches --not --remotes`;

/** Delete a closing session's sandbox, asking first once Claude has worked in it. False when the user keeps it. */
export async function deleteSandbox(session: Session, confirm?: IpcCaller["confirm"]) {
  const sandbox = session.sandbox;
  if (!sandbox || sandbox.deleted) return true;
  if (!session.agentSessionId || !sandbox.id) {
    // Claude never started, so there is no work to lose, and the session can set up a new sandbox when reopened.
    if (sandbox.id) await new Agent37(await sandboxKeys.read("api")).remove(sandbox.id);
    session.sandbox = { repo: sandbox.repo, setup: "creating" };
    return true;
  }
  if (!confirm) throw new Error("Close this session on the desktop to confirm deleting its Agent 37 sandbox.");
  if (session.status === "running" || session.status === "connecting") {
    throw new Error("Stop Claude before deleting the sandbox.");
  }
  const api = new Agent37(await sandboxKeys.read("api"));
  const result = await api.exec(sandbox.id, check).catch(() => null);
  const warning = result?.exit_code !== 0 ? "Birdsong couldn’t check for unpushed work."
    : result.stdout.trim() ? "There are uncommitted changes or unpushed commits."
    : "Git reported no uncommitted changes or unpushed commits.";
  const accepted = await confirm({
    type: "warning", message: `Delete the Agent 37 sandbox for ${sandbox.repo}?`,
    detail: `${warning} Closing permanently deletes all files in the sandbox. The transcript stays in History.`,
    action: "Delete Sandbox", defaultCancel: true,
  });
  if (!accepted) return false;
  await api.remove(sandbox.id);
  sandbox.deleted = true;
  session.agentSessionId = null;
  return true;
}
