import { dirname } from "node:path";
import { runCli } from "../shellEnv/runCli";

const PASSWORD_TIMEOUT_MS = 5 * 60_000;
const APPLESCRIPT = [
  "on run argv",
  'do shell script (item 1 of argv) with prompt "Birdsong needs your password to add its terminal command." with administrator privileges',
  "end run",
];

const quote = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;

/** Link each path to `target` after macOS asks for an administrator's password; cancelling it does nothing. */
export async function linkAsAdmin(target: string, paths: string[]): Promise<void> {
  const command = paths
    .map((path) => `mkdir -p ${quote(dirname(path))} && ln -sfn ${quote(target)} ${quote(path)}`)
    .join(" && ");
  const args = [...APPLESCRIPT.flatMap((line) => ["-e", line]), command];
  const { code, stderr } = await runCli("/usr/bin/osascript", args, PASSWORD_TIMEOUT_MS);
  const cancelled = stderr.includes("(-128)");
  if (code !== 0 && !cancelled) throw new Error(stderr.trim() || "Could not add the terminal command.");
}
