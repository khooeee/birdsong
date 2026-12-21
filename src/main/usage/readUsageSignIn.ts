import type { AgentKind } from "../../shared/agentKind";
import type { AgentSignIn } from "../../shared/agentSignIn";
import { agentCliPath } from "../agentHealth/agentCliPath";
import { AGENT_CLI_SPECS } from "../agentHealth/agentCliSpecs";
import { checkSignIn } from "../agentHealth/checkSignIn";

/** The agent's login for Usage, from its CLI's own status command; undefined when that can't tell. */
export async function readUsageSignIn(kind: AgentKind): Promise<AgentSignIn | undefined> {
  const spec = AGENT_CLI_SPECS[kind];
  if (!spec.signIn) return undefined;
  const path = await agentCliPath(kind);
  if (!path) return undefined;
  const signIn = await checkSignIn(path, spec);
  return signIn.state === "unknown" ? undefined : signIn;
}
