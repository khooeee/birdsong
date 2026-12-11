#!/usr/bin/env node
/**
 * The `birdsong` command: open files from a terminal as tabs in Birdsong's Home session.
 * README.md says how to install it.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const CONTROL_FILE = join(homedir(), ".birdsong", "control.json");

function fail(message) {
  console.error(`birdsong: ${message}`);
  process.exitCode = 1;
}

/** The arguments that are files, as absolute paths; complains about the rest. */
function existingFiles(args) {
  return args.map((arg) => resolve(arg)).filter((path) => {
    const stat = statSync(path, { throwIfNoEntry: false });
    if (!stat) fail(`no such file: ${path}`);
    else if (!stat.isFile()) fail(`not a file: ${path}`);
    return stat?.isFile();
  });
}

/** POST to the running app; null when it isn't running. */
async function postToApp(paths) {
  try {
    // A crash leaves control.json behind, so a refused connection also means not running.
    const { port, token } = JSON.parse(readFileSync(CONTROL_FILE, "utf8"));
    return await fetch(`http://127.0.0.1:${port}/files/open`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ paths }),
    });
  } catch {
    return null;
  }
}

/** Launch the Mac app this script is in with the files, as Finder would; false from a source checkout. */
function launchApp(paths) {
  const bundle = /^(.+\.app)\/Contents\/Resources\//.exec(fileURLToPath(import.meta.url))?.[1];
  return !!bundle && spawnSync("/usr/bin/open", ["-a", bundle, ...paths], { stdio: "inherit" }).status === 0;
}

async function open(paths) {
  const response = await postToApp(paths);
  if (!response) {
    if (!launchApp(paths)) fail("Birdsong isn't running");
  } else if (response.status === 404) {
    fail("the running Birdsong is too old for this command; update or restart it");
  } else if (!response.ok) {
    const { error } = await response.json().catch(() => ({}));
    fail(error ?? `Birdsong answered ${response.status}`);
  }
}

const args = process.argv.slice(2);
if (!args.length || args[0] === "-h" || args[0] === "--help") {
  console.log("Usage: birdsong <file>...\n\nOpen files in Birdsong.");
  if (!args.length) process.exitCode = 1;
} else {
  const paths = existingFiles(args);
  if (paths.length) await open(paths);
}
