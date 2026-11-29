import * as fs from "node:fs/promises";
import * as path from "node:path";

/** The entry itself may be a symlink; Git never follows one in its parent path. */
export async function gitWorkingFilePath(root: string, file: string): Promise<string> {
  const entry = path.join(root, file);
  const parent = path.dirname(entry);
  if (path.relative(parent, await fs.realpath(parent)) !== "") throw new Error("Invalid diff path.");
  return entry;
}
