import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

/**
 * The file or folder `name` names, relative to `cwd` unless absolute or under `~/`; null when nothing is there.
 * Sentence punctuation typed right after a mention ("see @a.ts.") is tried without.
 */
export function existingMentionPath(name: string, cwd: string): string | null {
  const bare = name.replace(/[.,;:!?)\]}'"]+$/, "");
  for (const candidate of bare && bare !== name ? [name, bare] : [name]) {
    const expanded = candidate === "~" || candidate.startsWith("~/") ? os.homedir() + candidate.slice(1) : candidate;
    const full = path.resolve(cwd, expanded);
    try {
      if (fs.statSync(full, { throwIfNoEntry: false })) return full;
    } catch {
      // ENOTDIR, EACCES and the like: not a path the agent can open.
    }
  }
  return null;
}
