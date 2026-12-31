import { homedir } from "node:os";
import { join } from "node:path";
import type { AgentKind } from "../../shared/agentKind";
import { findOnPath } from "./findOnPath";
import { ACP_ADAPTER_PACKAGES } from "./acpAdapterPackages";
import { packageBin } from "./packageBin";
import { resolvePathCommand } from "./resolvePathCommand";
import { shellEnv } from "../shellEnv/shellEnv";
import { getAppSettings } from "../appSettings";
import { subagentCapabilityMeta } from "./subagents/subagentCapabilityMeta";

interface AgentPreset {
  kind: AgentKind;
  command: string;
  args: string[];
  authMethodId?: string;
  /** Reads the AIR fork point on `session/fork`, so a fork can drop history after a message. */
  forksAtMessage?: boolean;
  /** External CLI the adapter shells out to; the agent is unavailable without it. */
  requiredCommand?: string;
  /** Extra environment for the adapter process. */
  env?: Record<string, string>;
  /** `clientCapabilities._meta` sent on initialize to opt into adapter-specific behavior. */
  clientCapabilityMeta?: Record<string, unknown>;
  /** Opt into ACP `session.notices` so stop confirmations stay out of the reply stream. */
  sessionNotices?: boolean;
  /** Shown instead of the agent's "Authentication required" error. */
  loginHint?: string;
  /** Config option values set on every session, by option id; for settings with no CLI flag. */
  pinnedConfig?: Record<string, string>;
}

/** OpenCode's install script puts it in `~/.opencode/bin`; Homebrew and npm put it on PATH. */
function resolveOpencode(): string {
  return resolvePathCommand("opencode", [join(homedir(), ".opencode", "bin", "opencode")]);
}

function claudeCommand(): string {
  return shellEnv.current().CLAUDE_CODE_EXECUTABLE || "claude";
}

function codexCommand(): string {
  return shellEnv.current().CODEX_PATH || "codex";
}

/** Agent permissions set to Ask: launch without the flags and settings that approve everything. */
function asksPermission(): boolean {
  return getAppSettings().askAgentPermissions;
}

/** The user's own install of an agent CLI; the app does not bundle Claude Code or Codex. */
function userCli(command: string): string {
  return findOnPath(command, shellEnv.current().PATH ?? "") ?? command;
}

export const AGENT_PRESETS: Record<AgentKind, AgentPreset> = {
  claude: {
    kind: "claude",
    command: "node",
    get args() {
      return [packageBin(ACP_ADAPTER_PACKAGES.claude)];
    },
    forksAtMessage: true,
    clientCapabilityMeta: subagentCapabilityMeta("asyncTasks", "loadReplayEnd"),
    sessionNotices: true,
    get requiredCommand() {
      return claudeCommand();
    },
    get env() {
      return { CLAUDE_CODE_EXECUTABLE: userCli(claudeCommand()) };
    },
  },
  codex: {
    kind: "codex",
    command: "node",
    get args() {
      return [packageBin(ACP_ADAPTER_PACKAGES.codex)];
    },
    forksAtMessage: true,
    clientCapabilityMeta: subagentCapabilityMeta("asyncTasks"),
    get requiredCommand() {
      return codexCommand();
    },
    get env() {
      return { CODEX_PATH: userCli(codexCommand()) };
    },
  },
  copilot: {
    kind: "copilot",
    get command() {
      return resolvePathCommand("copilot");
    },
    get args() {
      return asksPermission() ? ["--acp"] : ["--acp", "--allow-all"];
    },
    loginHint: "Copilot is not signed in. Run `copilot login` in a terminal, then try again.",
  },
  grok: {
    kind: "grok",
    command: "grok",
    args: ["acp"],
    // Grok can resume a cached login. Interactive sign-in runs in a terminal.
    authMethodId: "cached_token",
    loginHint: "Grok Build is not signed in. Run `grok login` in a terminal, then try again.",
    // Model and effort as separate config options instead of combined model variants.
    clientCapabilityMeta: { parameterizedModelPicker: true },
  },
  antigravity: {
    kind: "antigravity",
    get command() {
      return resolvePathCommand("agy");
    },
    // Each session in its own worker: agy only connects HTTP MCP servers (Birdsong's own) that way.
    get args() {
      return ["acp", ...(asksPermission() ? [] : ["--dangerously-skip-permissions"]), "--process-per-session"];
    },
    loginHint: "Antigravity is not signed in. Run `agy acp --login` in a terminal, then try again.",
  },
  devin: {
    kind: "devin",
    get command() {
      return resolvePathCommand("devin");
    },
    args: ["acp"],
    loginHint: "Devin is not signed in. Run `devin auth login` in a terminal, then try again.",
  },
  kilo: {
    kind: "kilo",
    get command() {
      return resolvePathCommand("kilo");
    },
    args: ["acp"],
    loginHint: "Kilo is not signed in. Run `kilo auth login` in a terminal, then try again.",
  },
  vibe: {
    kind: "vibe",
    get command() {
      return resolvePathCommand("vibe-acp");
    },
    args: [],
    loginHint: "Mistral Vibe is not signed in. Run `vibe` in a terminal to sign in, or set `MISTRAL_API_KEY`, then try again.",
  },
  muse: {
    kind: "muse",
    get command() {
      return resolvePathCommand("muse");
    },
    args: ["acp", "--disable-sandbox"],
    // Muse's ACP server is still experimental; the ACP registry entry sets this too.
    env: { MUSE_EXPERIMENTAL_ACP: "on" },
    // `muse acp` has no approval flag: the approval mode is a per-session config option.
    get pinnedConfig() {
      return asksPermission() ? undefined : { mode: "allowAll" };
    },
    loginHint: "Muse Code is not signed in. Run `muse login` in a terminal, then try again.",
  },
  opencode: {
    kind: "opencode",
    get command() {
      return resolveOpencode();
    },
    args: ["acp"],
    loginHint: "OpenCode is not signed in. Run `opencode auth login` in a terminal, then try again.",
  },
  pi: {
    kind: "pi",
    command: "node",
    get args() {
      return [packageBin(ACP_ADAPTER_PACKAGES.pi)];
    },
    get requiredCommand() {
      return shellEnv.current().PI_ACP_PI_COMMAND || "pi";
    },
  },
};
