import { stripAnsi } from "../../../shared/stripAnsi";
import type { CliRun } from "../../shellEnv/CliRun";

/** Everything a CLI printed as plain, non-empty lines, with leading marks like ✓ or │ dropped. */
export function cliText({ stdout, stderr }: CliRun): string[] {
  return stripAnsi(`${stdout}\n${stderr}`)
    .split("\n")
    .map((line) => line.replace(/^[^\p{L}\p{N}]+/u, "").trim())
    .filter(Boolean);
}
