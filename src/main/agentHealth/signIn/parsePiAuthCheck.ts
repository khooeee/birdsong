import type { AgentSignIn } from "../../../shared/agentSignIn";
import { isRecord } from "../../../shared/isRecord";
import type { CliRun } from "../../shellEnv/CliRun";
import { cliText } from "./cliText";

/** `pi auth check --json`: `{ status: ready | not_ready | invalid, provider }` for the default provider. */
export function parsePiAuthCheck(run: CliRun): AgentSignIn {
  let check: unknown;
  try {
    check = JSON.parse(run.stdout);
  } catch {
    return { state: "unknown", detail: cliText(run)[0] };
  }
  if (!isRecord(check)) return { state: "unknown" };
  const provider = typeof check.provider === "string" ? check.provider : undefined;
  if (check.status === "ready") return { state: "signedIn", detail: provider };
  if (check.status === "invalid") return { state: "signedOut", detail: `${provider ?? "Provider"}: invalid credentials` };
  return { state: "signedOut", detail: provider };
}
