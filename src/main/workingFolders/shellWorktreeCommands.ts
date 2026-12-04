import * as path from "node:path";
import type { ShellWord } from "../acp/shellCommands";
import { shellInvocations } from "../acp/shellInvocations";
import { gitInvocation } from "../acp/gitInvocation";

export type WorktreeCommand = {
  action: "add" | "remove";
  /** The directory git runs in, which picks the repository. */
  dir: string;
  /** The worktree path when it is literal; null when it needs an expansion such as `$(pwd)`. */
  path: string | null;
  /** The branch a `git worktree add` checks out, when named. */
  branch: string | null;
};

/** Options of `git worktree add` that take a value. */
const VALUE_OPTIONS = new Set(["-b", "-B", "--orphan", "--reason"]);
const BRANCH_OPTIONS = new Set(["-b", "-B", "--orphan"]);

/** The `git worktree add` / `git worktree remove` calls in a shell command. */
export function shellWorktreeCommands(command: string, cwd: string): WorktreeCommand[] {
  const found: WorktreeCommand[] = [];
  for (const invocation of shellInvocations(command, cwd)) {
    const git = gitInvocation(invocation.args, invocation.dir);
    const action = git?.args[1];
    if (!git || git.args[0] !== "worktree" || (action !== "add" && action !== "remove")) continue;
    const { operands, branch } = parseArgs(git.args.slice(2));
    const target = operands[0];
    found.push({
      action,
      dir: git.dir,
      path: target == null ? null : path.resolve(git.dir, target),
      // `git worktree add <path> <branch>` checks out an existing branch.
      branch: branch ?? (action === "add" ? operands[1] ?? null : null),
    });
  }
  return found;
}

/** Positional operands (null when not literal) and the branch an option names. */
function parseArgs(args: ShellWord[]): { operands: ShellWord[]; branch: string | null } {
  const operands: ShellWord[] = [];
  let branch: string | null = null;
  let options = true;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (options && arg === "--") options = false;
    else if (options && arg?.startsWith("-")) {
      if (VALUE_OPTIONS.has(arg)) {
        if (BRANCH_OPTIONS.has(arg)) branch = args[i + 1] ?? null;
        i++;
      }
    } else operands.push(arg ?? null);
  }
  return { operands, branch };
}
