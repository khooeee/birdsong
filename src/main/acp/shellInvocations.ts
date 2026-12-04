import * as path from "node:path";
import { shellCommands, type ShellWord } from "./shellCommands";

const SHELLS = new Set(["sh", "bash", "zsh"]);
/** Words that can precede a command without changing what it runs. */
const PREFIXES = new Set(["then", "do", "else", "{", "!"]);

export type ShellInvocation = { dir: string; args: ShellWord[] };

/**
 * Each simple command in a shell script with the directory it runs in, following literal `cd`s
 * and `sh -c '…'` scripts. It stops at a `cd` it cannot resolve, since later paths would be wrong.
 */
export function shellInvocations(command: string, cwd: string): ShellInvocation[] {
  const invocations: ShellInvocation[] = [];
  let dir = cwd;
  for (const words of shellCommands(command)) {
    const args = withoutPrefixes(words);
    if (args[0] === "cd") {
      const to = args[1];
      if (args.length !== 2 || to == null || to === "-") break;
      dir = path.resolve(dir, to);
      continue;
    }
    const script = inlineScript(args);
    if (script != null) invocations.push(...shellInvocations(script, dir));
    else invocations.push({ dir, args });
  }
  return invocations;
}

function withoutPrefixes(words: ShellWord[]): ShellWord[] {
  let i = 0;
  while (i < words.length && (PREFIXES.has(words[i] ?? "") || /^\w+=/.test(words[i] ?? ""))) i++;
  return words.slice(i);
}

/** The script of `bash -c '…'` / `/bin/zsh -lc '…'`. */
function inlineScript(args: ShellWord[]): string | null {
  if (args[0] == null || !SHELLS.has(path.basename(args[0]))) return null;
  const flag = args.findIndex((arg, i) => i > 0 && /^-[a-z]*c[a-z]*$/.test(arg ?? ""));
  return flag > 0 ? args[flag + 1] ?? null : null;
}
