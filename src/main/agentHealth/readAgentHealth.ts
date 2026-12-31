import type { AgentHealth } from "../../shared/agentHealth";
import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import { adapterVersion } from "./adapterVersion";
import { agentCliPath } from "./agentCliPath";
import { AGENT_CLI_SPECS } from "./agentCliSpecs";
import { checkSignIn } from "./checkSignIn";
import { commandLine } from "./commandLine";
import { compareVersions } from "./compareVersions";
import { detectInstallSource } from "./detectInstallSource";
import { readCliVersion } from "./readCliVersion";
import { readLatestVersion } from "./readLatestVersion";
import { requiredCliVersion } from "./requiredCliVersion";

/** Checks one agent's CLI now, with no cache: install, version and sign-in through the CLI itself, and its newest release. */
export async function readAgentHealth(kind: AgentKind): Promise<AgentHealth> {
  const spec = AGENT_CLI_SPECS[kind];
  const base = { agent: kind, name: AGENT_LABELS[kind], loginCommand: spec.login, adapterVersion: adapterVersion(kind) };
  const path = await agentCliPath(kind);
  if (!path) return { ...base, signIn: { state: "unknown" } };
  const source = detectInstallSource(path, spec);
  const [version, signIn, latestVersion] = await Promise.all([
    readCliVersion(path),
    checkSignIn(path, spec),
    readLatestVersion(source.latest),
  ]);
  const comparison = version && latestVersion ? compareVersions(version, latestVersion) : undefined;
  return {
    ...base,
    path,
    source: source.label,
    version,
    latestVersion,
    requiredVersion: requiredCliVersion(kind, version),
    updateAvailable: comparison === undefined ? undefined : comparison < 0,
    signIn,
    updateCommand: source.update && commandLine(source.update),
  };
}
