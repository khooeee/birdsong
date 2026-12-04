import * as fs from "node:fs";
import * as path from "node:path";
import type { FileChange } from "../../shared/fileChange";
import type { ShellWord } from "./shellCommands";
import { shellInvocations } from "./shellInvocations";
import { gitInvocation } from "./gitInvocation";

/** Renames a shell command makes with `mv` or `git mv`, as absolute paths resolved from `cwd`. */
export function shellMoves(command: string, cwd: string): FileChange[] {
  const moves: FileChange[] = [];
  for (const { dir, args } of shellInvocations(command, cwd)) {
    const move = moveArgs(args, dir);
    if (!move) continue;
    const target = move.paths.at(-1)!;
    const sources = move.paths.slice(0, -1);
    const into = sources.length > 1 || target.endsWith("/");
    for (const source of sources) {
      const from = path.resolve(move.dir, source);
      moves.push({ kind: "moved", fromPath: from, path: destination(from, path.resolve(move.dir, target), into) });
    }
  }
  return moves;
}

/** Operands of `mv` / `git mv` (sources then target) and the directory they are relative to. */
function moveArgs(words: ShellWord[], cwd: string): { dir: string; paths: string[] } | null {
  const git = gitInvocation(words, cwd);
  const args = git ? git.args : words;
  const dir = git ? git.dir : cwd;
  if (args[0] !== "mv") return null;
  // `git mv -n` is a dry run; `mv -t dir` puts the target first.
  const unsupported = git ? /^(-n|--dry-run)$/ : /^(-t|--target-directory)/;
  const paths: string[] = [];
  let options = true;
  for (const arg of args.slice(1)) {
    if (arg == null) return null;
    if (options && arg === "--") options = false;
    else if (options && arg.startsWith("-")) {
      if (unsupported.test(arg)) return null;
    } else paths.push(arg);
  }
  return paths.length >= 2 ? { dir, paths } : null;
}

/** `mv a dir` lands at `dir/a` when `dir` is a directory; known once the move has run. */
function destination(from: string, to: string, into: boolean): string {
  const inside = path.join(to, path.basename(from));
  if (into) return inside;
  return fs.statSync(to, { throwIfNoEntry: false })?.isDirectory() && fs.existsSync(inside) ? inside : to;
}
