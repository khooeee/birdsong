import * as fs from "node:fs/promises";
import * as path from "node:path";
import { runGit } from "../git/runGit";
import type { WorktreeCommand } from "./shellWorktreeCommands";

/** Clock slack between the tool call arriving and git writing the worktree. */
const SLACK_MS = 2_000;

/**
 * Worktrees a `git worktree add` just made. A literal path is used as is. Otherwise the repo's
 * linked worktrees qualify when created since `since` and, if the command named one, on its branch.
 */
export async function createdWorktrees(command: WorktreeCommand, since: number): Promise<string[]> {
  if (command.path && await isDirectory(command.path)) return [command.path];
  const list = await runGit(command.dir, ["worktree", "list", "--porcelain"]).catch(() => "");
  // The first entry is the main worktree, which `worktree add` never creates.
  const linked = parseWorktreeList(list).slice(1);
  const branch = command.branch && `refs/heads/${command.branch}`;
  const created = await Promise.all(linked.map(async (worktree) =>
    (!branch || worktree.branch === branch) && await createdSince(worktree.path, since) ? worktree.path : null));
  return created.filter((item): item is string => item !== null);
}

function parseWorktreeList(output: string): { path: string; branch: string | null }[] {
  return output.split("\n\n").flatMap((block) => {
    const lines = block.split("\n");
    const worktree = lines.find((line) => line.startsWith("worktree "))?.slice("worktree ".length);
    const branch = lines.find((line) => line.startsWith("branch "))?.slice("branch ".length) ?? null;
    return worktree ? [{ path: worktree, branch }] : [];
  });
}

/** A linked worktree's `.git` file is written once, when the worktree is added. */
async function createdSince(worktree: string, since: number): Promise<boolean> {
  const stat = await fs.stat(path.join(worktree, ".git")).catch(() => null);
  return stat !== null && stat.isFile() && stat.mtimeMs >= since - SLACK_MS;
}

async function isDirectory(folder: string): Promise<boolean> {
  return (await fs.stat(folder).catch(() => null))?.isDirectory() ?? false;
}
