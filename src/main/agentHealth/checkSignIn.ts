import type { AgentSignIn } from "../../shared/agentSignIn";
import { errorMessage } from "../../shared/errorMessage";
import { runCli } from "../shellEnv/runCli";
import type { AgentCliSpec } from "./AgentCliSpec";

/** Asks the CLI's own status command whether it is signed in; never reads credentials itself. */
export async function checkSignIn(cliPath: string, spec: AgentCliSpec): Promise<AgentSignIn> {
  const check = spec.signIn;
  if (!check) return { state: "unknown", detail: "The CLI has no status command" };
  const args = typeof check.args === "function" ? await check.args() : check.args;
  if (!args) return { state: "unknown", detail: "No default provider to check" };
  try {
    const signIn = check.parse(await runCli(cliPath, args, 20_000));
    if (signIn.endsAt === undefined || !check.endsFrom) return signIn;
    const window = await runCli(cliPath, check.endsFrom.args, 20_000).catch(() => undefined);
    const endsFrom = window && check.endsFrom.parse(window);
    return endsFrom === undefined ? signIn : { ...signIn, endsFrom };
  } catch (error) {
    return { state: "unknown", detail: errorMessage(error) };
  }
}
