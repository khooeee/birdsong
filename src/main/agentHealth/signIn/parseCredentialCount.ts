import type { AgentSignIn } from "../../../shared/agentSignIn";
import type { CliRun } from "../../shellEnv/CliRun";
import { cliText } from "./cliText";

function plural(count: number): string {
  return `${count} credential${count === 1 ? "" : "s"}`;
}

/**
 * `auth list` (Kilo, OpenCode): signed in when any provider credential is stored. Kilo ends with
 * an "N credentials" line under a "Credentials <file>" header; OpenCode prints one row per provider.
 */
export function parseCredentialCount(run: CliRun): AgentSignIn {
  const lines = cliText(run);
  if (run.code !== 0) return { state: "unknown", detail: lines[0] };
  const total = lines.map((line) => /^(\d+) credentials?$/i.exec(line)).find(Boolean);
  const count = total ? Number(total[1]) : lines.filter((line) => !/credentials/i.test(line)).length;
  return count > 0 ? { state: "signedIn", detail: plural(count) } : { state: "signedOut", detail: "No credentials" };
}
