import { access, constants, lstat, readlink, realpath } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import type { TerminalCommand } from "../../shared/terminalCommand";
import { shellEnv } from "../shellEnv/shellEnv";
import { terminalCommandScript } from "./terminalCommandScript";

const NAMES = ["birdsong", "bs"];
/** On every Mac's PATH, but usually needs an administrator's password. */
const SYSTEM_DIR = "/usr/local/bin";

/** The best PATH folder to add a command to: one that needs no password, if there is one. */
async function folderFor(pathDirs: string[]): Promise<string> {
  const home = homedir();
  for (const dir of [join(home, ".local", "bin"), join(home, "bin"), "/opt/homebrew/bin"]) {
    if (!pathDirs.includes(dir)) continue;
    const writable = await access(dir, constants.W_OK).then(() => true, () => false);
    if (writable) return dir;
  }
  return SYSTEM_DIR;
}

/** What `name` is in one folder; null when it isn't there. */
async function commandIn(dir: string, name: string, script: string): Promise<TerminalCommand | null> {
  const path = join(dir, name);
  const stat = await lstat(path).catch(() => null);
  if (!stat) return null;
  if (!stat.isSymbolicLink()) return { name, state: "taken", path };
  const [target, real] = await Promise.all([readlink(path), realpath(path).catch(() => null)]);
  if (real && real === (await realpath(script).catch(() => null))) return { name, state: "linked", path };
  // A link to another copy of Birdsong, perhaps since moved or deleted, can be replaced.
  return { name, state: target.endsWith("/cli/birdsong.mjs") ? "missing" : "taken", path };
}

/** How the terminal command's names stand on the PATH a new terminal would have. */
export async function readTerminalCommands(): Promise<TerminalCommand[]> {
  const { PATH = "" } = await shellEnv.get();
  const dirs = PATH.split(":").filter((dir) => isAbsolute(dir)).map((dir) => resolve(dir));
  const folder = await folderFor(dirs);
  const script = terminalCommandScript();
  return Promise.all(NAMES.map(async (name) => {
    // The folder to link into comes last, in case it isn't on PATH.
    for (const dir of [...dirs, folder]) {
      const found = await commandIn(dir, name, script);
      if (found) return found;
    }
    return { name, state: "missing" as const, path: join(folder, name) };
  }));
}
