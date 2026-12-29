import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

/** The source checkout this server was built in: the nearest folder above it with a `package.json`. */
export function packageRoot(): string {
  let dir = __dirname;
  while (!existsSync(join(dir, "package.json"))) {
    const parent = dirname(dir);
    if (parent === dir) throw new Error("birdsong-server has to stay in the Birdsong folder it was built in.");
    dir = parent;
  }
  return dir;
}
