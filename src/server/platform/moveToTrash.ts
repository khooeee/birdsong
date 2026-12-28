import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { linuxTrash } from "./linuxTrash";

const run = promisify(execFile);

/** Move a file or folder to the Trash. macOS 15 and later come with a command for it. */
export async function moveToTrash(path: string): Promise<void> {
  if (process.platform === "darwin") await run("/usr/bin/trash", [path]);
  else await linuxTrash(path);
}
