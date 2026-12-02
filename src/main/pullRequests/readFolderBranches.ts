import type { FolderBranch } from "./FolderBranch";
import { readFolderBranch } from "./readFolderBranch";

/** Few enough git processes at once that a startup sweep of the whole rail stays light. */
const CONCURRENCY = 6;

/** Feature branches checked out in each folder; folders on a default branch or not in a GitHub repo are left out. */
export async function readFolderBranches(folders: string[]): Promise<Map<string, FolderBranch>> {
  const branches = new Map<string, FolderBranch>();
  const queue = [...new Set(folders)];
  const worker = async () => {
    for (let folder = queue.shift(); folder !== undefined; folder = queue.shift()) {
      const branch = await readFolderBranch(folder);
      if (branch) branches.set(folder, branch);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return branches;
}
