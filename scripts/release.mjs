/**
 * Releases Birdsong from this Mac: bumps the version, builds the Mac `.dmg` here and the Ubuntu `.deb` over SSH, then
 * pushes the version with its tag and creates the GitHub Release. Nothing is public until both files are ready.
 *
 *   npm run release                    0.0.34 → 0.0.35
 *   npm run release -- minor           0.0.34 → 0.1.0 (or major)
 *   npm run release -- --dry-run       build both files, publish nothing
 *
 * It builds what is on GitHub's main branch in a folder of its own, so local changes neither matter nor get in.
 */
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findSetup } from "./release/find-setup.mjs";
import { makeDeb } from "./release/make-deb.mjs";
import { makeDmg } from "./release/make-dmg.mjs";
import { publish } from "./release/publish.mjs";
import { read } from "./release/run.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const started = Date.now();

/** Progress of one part of the release, with the minutes so far. */
function say(part, text) {
  const seconds = Math.round((Date.now() - started) / 1000);
  console.log(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}  ${part}: ${text}`);
}

/** Commit the next version in `source`; returns it. */
async function bumpVersion(source, bump) {
  const version = (await read("npm", ["version", bump, "--no-git-tag-version"], { cwd: source })).replace(/^v/, "");
  if (await read("git", ["ls-remote", "origin", `refs/tags/v${version}`], { cwd: source })) throw new Error(`v${version} is already on GitHub.`);
  await read("git", ["commit", "-am", version], { cwd: source });
  return version;
}

async function release(bump, dryRun) {
  const setup = await findSetup();
  await read("git", ["fetch", "origin", "main"], { cwd: root });
  const parent = mkdtempSync(join(tmpdir(), "birdsong-release-"));
  const source = join(parent, "birdsong");
  await read("git", ["worktree", "add", "--detach", source, "origin/main"], { cwd: root });
  try {
    const version = await bumpVersion(source, bump);
    const out = join(root, "out", "release", `v${version}`);
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    say(`v${version}`, `files and logs go to ${out}`);
    const part = (name) => ({ source, out, version, ...setup, log: join(out, `${name.toLowerCase()}.log`), say: (text) => say(name, text) });
    // Wait for both, so a failed one doesn't leave the other building in a folder that is being removed.
    const builds = await Promise.allSettled([makeDmg(part("Mac")), makeDeb(part("Ubuntu"))]);
    const failures = builds.filter(({ status }) => status === "rejected").map(({ reason }) => reason.message);
    if (failures.length) throw new Error(`Nothing was published.\n${failures.join("\n\n")}`);
    if (dryRun) return say(`v${version}`, "both files are ready. This was a dry run, so nothing was published.");
    say(`v${version}`, `released at ${await publish({ source, version, files: builds.map(({ value }) => value) })}`);
  } finally {
    await read("git", ["worktree", "remove", "--force", source], { cwd: root });
    rmSync(parent, { recursive: true, force: true });
  }
  await updateCheckout();
}

/** Bring this folder's main branch up to the new version, as `npm version` would. Skipped when changes are in the way. */
async function updateCheckout() {
  if ((await read("git", ["branch", "--show-current"], { cwd: root })) !== "main") return;
  await read("git", ["pull", "--ff-only", "origin", "main"], { cwd: root }).catch(() => undefined);
}

const { values, positionals } = parseArgs({ allowPositionals: true, options: { "dry-run": { type: "boolean", default: false } } });
const [bump = "patch", ...rest] = positionals;
if (rest.length || !["patch", "minor", "major"].includes(bump)) {
  console.error("Usage: npm run release -- [patch|minor|major] [--dry-run]");
  process.exit(1);
}
try {
  await release(bump, values["dry-run"]);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
