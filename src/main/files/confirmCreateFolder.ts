import * as fs from "node:fs/promises";
import { isMissingFolder } from "./isMissingFolder";
import type { IpcCaller } from "../ipc/IpcCaller";

/** Offer to create `cwd` when it does not exist; false when the user declines. */
export async function confirmCreateFolder(caller: Pick<IpcCaller, "confirm">, cwd: string): Promise<boolean> {
  if (!(await isMissingFolder(cwd))) return true;
  const confirmed = await caller.confirm({
    type: "question",
    action: "Create Folder",
    message: "This folder doesn't exist. Do you want to create it?",
    detail: cwd,
  });
  if (!confirmed) return false;
  await fs.mkdir(cwd, { recursive: true });
  return true;
}
