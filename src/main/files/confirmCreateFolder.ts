import type { BrowserWindow } from "electron";
import * as fs from "node:fs/promises";
import { isMissingFolder } from "./isMissingFolder";
import { windowDialog } from "../dialogs/windowDialog";

/** Offer to create `cwd` when it does not exist; false when the user declines. */
export async function confirmCreateFolder(win: BrowserWindow | null, cwd: string): Promise<boolean> {
  if (!(await isMissingFolder(cwd))) return true;
  const confirmed = await windowDialog.confirm(win, {
    type: "question",
    action: "Create Folder",
    message: "This folder doesn't exist. Do you want to create it?",
    detail: cwd,
  });
  if (!confirmed) return false;
  await fs.mkdir(cwd, { recursive: true });
  return true;
}
