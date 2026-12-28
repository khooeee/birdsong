/**
 * Packs `birdsong-server` for a release as `out/make/server/birdsong-server.tgz`, which `npm install -g` takes.
 * Its dependencies are inside, at the versions in `package-lock.json`. Run with `npm run server:make`.
 */
import { execFileSync } from "node:child_process";
import { cpSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serverPackages } from "./lib/server-packages.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const out = join(root, "out", "make", "server");
const { version, license, dependencies } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const manifest = {
  // Not on npm. The scope keeps `npm update -g` from finding a stranger's package with the plain name.
  name: "@khooeee/birdsong-server",
  version,
  description: "Birdsong without a window, for its phone apps and Birdsong on other computers to connect to",
  license,
  repository: "github:khooeee/birdsong",
  bin: { "birdsong-server": "assets/server/birdsong-server.mjs" },
  // The first with full-text search in its SQLite, which Find in History needs.
  engines: { node: ">=22.16" },
  os: ["darwin", "linux"],
  dependencies: Object.fromEntries(serverPackages.map((name) => [name, dependencies[name]])),
  bundleDependencies: serverPackages,
};

const stage = mkdtempSync(join(tmpdir(), "birdsong-server-"));
const npm = (...args) => execFileSync("npm", args, { cwd: stage, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
try {
  for (const path of ["dist/server", "assets/server", "assets/pi-mcp", "LICENSE", "package-lock.json"]) {
    cpSync(join(root, path), join(stage, path), { recursive: true });
  }
  writeFileSync(join(stage, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  // First drop what only the desktop app needs from the lock file, keeping the versions of the rest.
  npm("install", "--package-lock-only", "--ignore-scripts", "--no-audit", "--no-fund");
  // The adapters bring their own Claude and Codex, 1 GB of them, as optional packages. Birdsong runs the user's.
  npm("ci", "--omit=optional", "--ignore-scripts", "--no-audit", "--no-fund");
  forgetOptionalPackages(join(stage, "node_modules"));
  const [{ filename }] = JSON.parse(npm("pack", "--json"));
  mkdirSync(out, { recursive: true });
  rmSync(join(out, "birdsong-server.tgz"), { force: true });
  cpSync(join(stage, filename), join(out, "birdsong-server.tgz"));
} finally {
  rmSync(stage, { recursive: true, force: true });
}
console.log(join(out, "birdsong-server.tgz"));

/** Otherwise `npm install -g` would notice that they are missing and download them. */
function forgetOptionalPackages(modules) {
  for (const path of globSync("**/package.json", { cwd: modules })) {
    const file = join(modules, path);
    const { optionalDependencies, ...rest } = JSON.parse(readFileSync(file, "utf8"));
    if (optionalDependencies) writeFileSync(file, `${JSON.stringify(rest, null, 2)}\n`);
  }
}
