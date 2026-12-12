import { existsSync } from "node:fs";
import type { AgentKind } from "../../shared/agentKind";
import { orderAgents } from "../../shared/orderAgents";
import { getAppSettings } from "../appSettings";
import { findOnPath } from "./findOnPath";
import { AGENT_PRESETS } from "./presets";
import { findGrokBuild } from "./findGrokBuild";
import { shellEnv } from "../shellEnv/shellEnv";

function commandExists(command: string, searchPath: string): boolean {
  return findOnPath(command, searchPath) !== undefined;
}

function isAvailable(kind: AgentKind, searchPath: string): boolean {
  try {
    // Adapter `args` getters throw when the ACP package is not installed.
    const { command, args, requiredCommand } = AGENT_PRESETS[kind];
    return (
      args.every((arg) => !arg.startsWith("/") || existsSync(arg)) &&
      commandExists(command, searchPath) &&
      (requiredCommand === undefined || commandExists(requiredCommand, searchPath))
    );
  } catch {
    return false;
  }
}

/** Agents whose CLI and ACP adapter resolve on the shell's PATH, in the saved agent order. */
export async function availableAgents(): Promise<AgentKind[]> {
  const searchPath = (await shellEnv.get()).PATH ?? "";
  const grok = await findGrokBuild(searchPath);
  const installed = (Object.keys(AGENT_PRESETS) as AgentKind[]).filter((kind) =>
    kind === "grok" ? grok !== undefined : isAvailable(kind, searchPath),
  );
  return orderAgents(getAppSettings().agentOrder, installed);
}
