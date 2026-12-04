import * as path from "node:path";
import type { ShellWord } from "./shellCommands";

/** A `git` command's subcommand words and the directory it runs in, after `-C` / `-c` options. */
export function gitInvocation(args: ShellWord[], dir: string): { dir: string; args: ShellWord[] } | null {
  if (args[0] !== "git") return null;
  let i = 1;
  while (args[i]?.startsWith("-")) {
    if (args[i] === "-C") {
      const to = args[i + 1];
      if (to == null) return null;
      dir = path.resolve(dir, to);
    }
    i += args[i] === "-C" || args[i] === "-c" ? 2 : 1;
  }
  return { dir, args: args.slice(i) };
}
