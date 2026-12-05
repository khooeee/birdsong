import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import type { AgentUpdateResult } from "../../shared/agentUpdateResult";
import { errorMessage } from "../../shared/errorMessage";
import { stripAnsi } from "../../shared/stripAnsi";
import { runCli } from "../shellEnv/runCli";
import { agentCliPath } from "./agentCliPath";
import { AGENT_CLI_SPECS } from "./agentCliSpecs";
import { detectInstallSource } from "./detectInstallSource";
import { readAgentHealth } from "./readAgentHealth";
import { readCliVersion } from "./readCliVersion";

/** Package managers can take a while; long enough for a slow download, short of hanging forever. */
const TIMEOUT_MS = 10 * 60_000;
/** Tell Homebrew and installer scripts there is nobody to answer a prompt. */
const UPDATE_ENV = { NONINTERACTIVE: "1", HOMEBREW_NO_ENV_HINTS: "1" };

let queue: Promise<unknown> = Promise.resolve();

function lastLines(text: string, count: number): string {
  return stripAnsi(text).trim().split("\n").filter((line) => line.trim()).slice(-count).join("\n");
}

/** Runs the update and says how it went: a failure's last output lines, or the version change. */
async function runUpdate(kind: AgentKind, onUpdated: () => void): Promise<AgentUpdateResult> {
  const name = AGENT_LABELS[kind];
  const path = await agentCliPath(kind);
  if (!path) throw new Error(`${name} is not installed`);
  const [command, ...args] = detectInstallSource(path, AGENT_CLI_SPECS[kind]).update ?? [];
  if (!command) throw new Error(`Birdsong cannot update this ${name} install`);
  const before = await readCliVersion(path);
  let failure: string | undefined;
  try {
    const run = await runCli(command, args, TIMEOUT_MS, UPDATE_ENV);
    if (run.code !== 0) failure = lastLines(`${run.stdout}\n${run.stderr}`, 3) || `Update exited with ${run.code}`;
  } catch (error) {
    failure = errorMessage(error);
  }
  const health = await readAgentHealth(kind);
  if (failure) return { ok: false, message: failure, health };
  const after = health.version;
  if (after !== before) onUpdated();
  if (!after || !before) return { ok: true, message: "Update completed. Version change couldn’t be verified.", health };
  if (after !== before) return { ok: true, message: `Updated ${before} → ${after}`, health };
  const message = health.updateAvailable === false ? "Already up to date" : "Installed version unchanged";
  return { ok: true, message, health };
}

/**
 * Updates one agent's CLI through whatever installed it, one update at a time since Homebrew
 * holds a lock. `onUpdated` runs when the version changed, so new sessions start the new CLI.
 */
export function updateAgentCli(kind: AgentKind, onUpdated: () => void): Promise<AgentUpdateResult> {
  const run = queue.then(() => runUpdate(kind, onUpdated));
  queue = run.catch(() => undefined);
  return run;
}
