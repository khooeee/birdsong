import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

/** The folder this server was installed in, or the source checkout: the nearest one above it with a `package.json`. */
export function packageRoot(): string {
  let dir = __dirname;
  while (!existsSync(join(dir, "package.json"))) {
    const parent = dirname(dir);
    if (parent === dir) throw new Error("birdsong-server is missing its package.json. Install it again.");
    dir = parent;
  }
  return dir;
}
