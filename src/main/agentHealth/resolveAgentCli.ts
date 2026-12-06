import { basename } from "node:path";
import type { AgentKind } from "../../shared/agentKind";
import { findOnPath } from "../acp/findOnPath";
import { resolveCursorCli } from "../acp/resolveCursorCli";
import { shellEnv } from "../shellEnv/shellEnv";
import { agentCli } from "../usage/agentCli";
import type { AgentCliSpec } from "./AgentCliSpec";
import { AGENT_CLI_SPECS } from "./agentCliSpecs";
import { grokBuildCliSpec } from "./grokBuildCliSpec";

/** The installed CLI and the commands that apply to it. */
export async function resolveAgentCli(kind: AgentKind): Promise<{ path?: string; spec: AgentCliSpec }> {
  const searchPath = (await shellEnv.get()).PATH ?? "";
  const spec = AGENT_CLI_SPECS[kind];
  if (kind === "cursor") {
    const cursor = await resolveCursorCli(searchPath);
    if (!cursor) return { spec: grokBuildCliSpec };
    const installedSpec = cursor.grokBuild ? grokBuildCliSpec : spec;
    return { path: cursor.path, spec: { ...installedSpec, login: `${basename(cursor.path)} login` } };
  }
  return { path: findOnPath(spec.command ?? agentCli(kind), searchPath), spec };
}
