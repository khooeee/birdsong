import * as fs from "node:fs/promises";
import * as path from "node:path";
import { resolveInsideCwd } from "./resolveInsideCwd";
import type { IpcCaller } from "../ipc/IpcCaller";
import { currentPlatform } from "../platform/currentPlatform";

/**
 * Ask, then move a file or folder under the session cwd to the Trash. `unsaved` warns that open
 * edits go with it. False when the user cancels.
 */
export async function trashSessionFile(
  caller: Pick<IpcCaller, "confirm">,
  cwd: string,
  relPath: string,
  unsaved: boolean,
): Promise<boolean> {
  const target = resolveInsideCwd(cwd, relPath);
  if (target === path.resolve(cwd)) throw new Error("The project folder itself cannot be deleted.");
  const isFolder = (await fs.lstat(target)).isDirectory();
  const confirmed = await caller.confirm({
    type: "warning",
    action: "Move to Trash",
    message: `Are you sure you want to delete ${path.basename(target)}${isFolder ? " and its contents" : ""}?`,
    detail: `${unsaved ? "Your unsaved changes will be lost. " : ""}You can restore it from the Trash.`,
  });
  if (!confirmed) return false;
  await currentPlatform.get().trash(target);
  return true;
}
