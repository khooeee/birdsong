import type { CliRun } from "../../shellEnv/CliRun";

/** What the command printed, as JSON; undefined when it isn't JSON. */
export function jsonOutput(run: CliRun): unknown {
  try {
    return JSON.parse(run.stdout);
  } catch {
    return undefined;
  }
}
