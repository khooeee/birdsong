import { constants } from "node:fs";
import * as fs from "node:fs/promises";
import { gitWorkingFilePath } from "./gitWorkingFilePath";

const MAX_BYTES = 2 * 1024 * 1024;

/** Read a working-tree file, treating a symlink itself as its link text, as Git does. */
export async function readGitWorkingFile(root: string, file: string): Promise<Buffer | null> {
  const entry = await gitWorkingFilePath(root, file);
  const stat = await fs.lstat(entry);
  if (stat.isSymbolicLink()) return Buffer.from(await fs.readlink(entry));
  if (!stat.isFile() || stat.size > MAX_BYTES) return null;

  const handle = await fs.open(entry, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    if (!(await handle.stat()).isFile()) return null;
    const bytes = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < bytes.length) {
      const { bytesRead } = await handle.read(bytes, offset, bytes.length - offset, offset);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    return bytes.subarray(0, offset);
  } finally {
    await handle.close();
  }
}
