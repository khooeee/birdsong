import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { closeSync, openSync, readFileSync } from "node:fs";
import { promisify } from "node:util";

const exec = promisify(execFile);

/** What a quick command prints, trimmed. Rejects with its error output when it fails. */
export async function read(command, args, options = {}) {
  try {
    const { stdout } = await exec(command, args, { ...options, encoding: "utf8" });
    return stdout.trim();
  } catch (error) {
    throw new Error(`${command} ${args[0]} failed: ${error.stderr?.trim() || error.message}`);
  }
}

/** Run a slow command with its output added to the file `log`. Rejects with the end of that file when it fails. */
export async function run(log, command, args, options = {}) {
  const file = openSync(log, "a");
  try {
    const child = spawn(command, args, { stdio: ["ignore", file, file], ...options });
    const [code] = await once(child, "exit");
    if (code === 0) return;
  } finally {
    closeSync(file);
  }
  const end = readFileSync(log, "utf8").trimEnd().split("\n").slice(-20).join("\n");
  throw new Error(`${command} ${args.slice(0, 2).join(" ")} failed:\n${end}\n\nFull log: ${log}`);
}
