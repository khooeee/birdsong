/**
 * Build the renderer once for `npm start`, then copy it where the packaged app
 * already loads it from. Forge deletes `.vite` on every start, so the bundle
 * lives in `.cache` and is rebuilt only when the UI source changes.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const cacheDir = path.join(projectRoot, ".cache", "dev-renderer");
const outDir = path.join(projectRoot, ".vite", "renderer", "main_window");
const stamp = path.join(cacheDir, "index.html");

const sourceRoots = [
  path.join(projectRoot, "index.html"),
  path.join(projectRoot, "package-lock.json"),
  path.join(projectRoot, "vite.renderer.config.ts"),
  path.join(projectRoot, "src", "renderer.tsx"),
  path.join(projectRoot, "src", "renderer"),
  path.join(projectRoot, "src", "shared"),
];

function newestMtime(target) {
  const stats = statSync(target);
  if (!stats.isDirectory()) return stats.mtimeMs;
  let newest = stats.mtimeMs;
  for (const name of readdirSync(target)) {
    newest = Math.max(newest, newestMtime(path.join(target, name)));
  }
  return newest;
}

function cacheIsFresh() {
  if (!existsSync(stamp)) return false;
  const built = statSync(stamp).mtimeMs;
  return sourceRoots.every((root) => !existsSync(root) || newestMtime(root) <= built);
}

export async function buildDevRenderer() {
  if (!cacheIsFresh()) {
    await build({
      configFile: path.join(projectRoot, "vite.renderer.config.ts"),
      base: "./",
      build: { outDir: cacheDir, emptyOutDir: true },
    });
  }
  mkdirSync(path.dirname(outDir), { recursive: true });
  cpSync(cacheDir, outDir, { recursive: true });
}
