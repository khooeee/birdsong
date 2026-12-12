import { stat } from "node:fs/promises";

/** A registered path can disappear or stop pointing to a directory. */
export async function isMissingWorkingFolder(path: string): Promise<boolean> {
  try {
    return !(await stat(path)).isDirectory();
  } catch (err) {
    const { code } = err as NodeJS.ErrnoException;
    return code === "ENOENT" || code === "ENOTDIR";
  }
}
