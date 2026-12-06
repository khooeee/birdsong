import type { AgentHealth } from "../../shared/agentHealth";
import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import { adapterVersion } from "./adapterVersion";
import { resolveAgentCli } from "./resolveAgentCli";
import { checkSignIn } from "./checkSignIn";
import { commandLine } from "./commandLine";
import { compareVersions } from "./compareVersions";
import { detectInstallSource } from "./detectInstallSource";
import { readCliVersion } from "./readCliVersion";
import { readLatestVersion } from "./readLatestVersion";

/** Checks one agent's CLI now, with no cache: install, version and sign-in through the CLI itself, and its newest release. */
export async function readAgentHealth(kind: AgentKind): Promise<AgentHealth> {
  const { path, spec } = await resolveAgentCli(kind);
  const base = { agent: kind, name: AGENT_LABELS[kind], loginCommand: spec.login, adapterVersion: adapterVersion(kind) };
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
    updateAvailable: comparison === undefined ? undefined : comparison < 0,
    signIn,
    updateCommand: source.update && commandLine(source.update),
  };
}
