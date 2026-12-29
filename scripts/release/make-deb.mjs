import { spawn } from "node:child_process";
import { once } from "node:events";
import { createWriteStream, openSync } from "node:fs";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";

/** Builds in a new folder and removes it. Only the finished file goes to standard output. */
const BUILD = `set -e
folder=$(mktemp -d "\${TMPDIR:-/tmp}/birdsong-release.XXXXXX")
trap 'rm -rf "$folder"' EXIT
cd "$folder"
tar x
npm ci --no-audit --no-fund >&2
npm run make -- --platform=linux --arch=x64 >&2
cat out/make/deb/x64/*.deb`;

/** Build the committed code in `source` on the Ubuntu computer, over SSH. The `.deb` in `out`. */
export async function makeDeb({ source, out, version, log, ubuntuHost, say }) {
  say(`building on ${ubuntuHost}`);
  const deb = join(out, `birdsong_${version}_amd64.deb`);
  const errors = openSync(log, "a");
  const code = spawn("git", ["archive", "--format=tar", "HEAD"], { cwd: source, stdio: ["ignore", "pipe", errors] });
  const build = spawn("ssh", ["-o", "BatchMode=yes", ubuntuHost, BUILD], { stdio: ["pipe", "pipe", errors] });
  const ended = Promise.all([once(code, "exit"), once(build, "exit")]);
  // A build that fails early stops reading; its exit code below says so.
  pipeline(code.stdout, build.stdin).catch(() => undefined);
  await pipeline(build.stdout, createWriteStream(deb));
  const [[archived], [built]] = await ended;
  if (archived !== 0 || built !== 0) throw new Error(`The Ubuntu build failed. Full log: ${log}`);
  say("done");
  return deb;
}
