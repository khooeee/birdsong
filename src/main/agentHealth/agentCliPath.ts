import type { AgentKind } from "../../shared/agentKind";
import { findOnPath } from "../acp/findOnPath";
import { findGrokBuild } from "../acp/findGrokBuild";
import { shellEnv } from "../shellEnv/shellEnv";
import { agentCli } from "../usage/agentCli";
import { AGENT_CLI_SPECS } from "./agentCliSpecs";

/** Absolute path of the agent's own CLI on the shell's PATH; undefined when it is not installed. */
export async function agentCliPath(kind: AgentKind): Promise<string | undefined> {
  const searchPath = (await shellEnv.get()).PATH ?? "";
  if (kind === "cursor") return findGrokBuild(searchPath);
  return findOnPath(AGENT_CLI_SPECS[kind].command ?? agentCli(kind), searchPath);
}
