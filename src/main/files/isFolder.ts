import { stat } from "node:fs/promises";

/** True when `path` is a folder now; false when it is missing, unreadable or a file. */
export async function isFolder(path: string): Promise<boolean> {
  return stat(path).then((found) => found.isDirectory(), () => false);
}
