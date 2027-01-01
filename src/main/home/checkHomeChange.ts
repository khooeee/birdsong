import * as os from "node:os";
import * as path from "node:path";
import type { AgentKind } from "../../shared/agentKind";
import type { HomeChangeCheck } from "../../shared/homeChangeCheck";
import type { Session } from "../../shared/session";
import { isFolder } from "../files/isFolder";
import type { IpcCaller } from "../ipc/IpcCaller";
import { confirmStopHome } from "./confirmStopHome";

/**
 * Check a Home folder and agent before Settings saves them. The folder must already exist (Birdsong never
 * creates it); `~` expands. Replacing a Home chat mid-turn asks first.
 */
export async function checkHomeChange(
  caller: Pick<IpcCaller, "confirm">,
  home: Session | undefined,
  cwd: string,
  agent: AgentKind,
): Promise<HomeChangeCheck> {
  const folder = cwd.trim().replace(/^~(?=$|\/)/, os.homedir());
  if (folder && !path.isAbsolute(folder)) return { ok: false, error: "Use a full path for the Home folder." };
  if (folder && !(await isFolder(folder))) return { ok: false, error: `Home folder not found: ${folder}` };
  const replaces = !!home && (home.cwd !== folder || home.agent !== agent);
  if (replaces && home.status === "running" && !(await confirmStopHome(caller, "Switch"))) return { ok: false };
  return { ok: true, cwd: folder };
}
