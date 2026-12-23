import type { AgentKind } from "../../shared/agentKind";
import type { AgentCliSpec } from "./AgentCliSpec";
import { parseClaudeAuthStatus } from "./signIn/parseClaudeAuthStatus";
import { parseClaudeLoginWindow } from "./signIn/parseClaudeLoginWindow";
import { parseCodexLoginStatus } from "./signIn/parseCodexLoginStatus";
import { parseCredentialCount } from "./signIn/parseCredentialCount";
import { parseDevinAuthStatus } from "./signIn/parseDevinAuthStatus";
import { parseGrokWhoami } from "./signIn/parseGrokWhoami";
import { parsePiAuthCheck } from "./signIn/parsePiAuthCheck";
import { piAuthCheckArgs } from "./signIn/piAuthCheckArgs";

/**
 * Each agent CLI's own sign-in status, self-update command and release listing. Agents without a status command
 * show "unknown". Devin, Mistral Vibe and Muse Code have no self-update that runs without a prompt,
 * so Birdsong updates them only through Homebrew, npm or uv.
 */
export const AGENT_CLI_SPECS: Record<AgentKind, AgentCliSpec> = {
  antigravity: { login: "agy acp --login", selfUpdate: ["update"] },
  claude: {
    login: "claude auth login",
    signIn: {
      args: ["auth", "status"],
      parse: parseClaudeAuthStatus,
      endsFrom: { args: ["auth", "status", "--text"], parse: parseClaudeLoginWindow },
    },
    selfUpdate: ["update"],
  },
  codex: {
    login: "codex login",
    signIn: { args: ["login", "status"], parse: parseCodexLoginStatus },
    selfUpdate: ["update"],
    latest: { github: "openai/codex" },
  },
  copilot: {
    login: "copilot login",
    selfUpdate: ["update"],
    preferSelfUpdate: true,
    latest: { github: "github/copilot-cli" },
  },
  grok: {
    login: "grok login",
    signIn: { args: ["whoami", "--format", "json"], parse: parseGrokWhoami },
    selfUpdate: ["update"],
    latest: { page: "https://x.ai/cli/unified/latest", pattern: /^\s*(\d+\.\d+\.\d+(?:-[\w.-]+)?)\s*$/ },
  },
  devin: { login: "devin auth login", signIn: { args: ["auth", "status"], parse: parseDevinAuthStatus } },
  kilo: {
    login: "kilo auth login",
    signIn: { args: ["auth", "list"], parse: parseCredentialCount },
    selfUpdate: ["upgrade"],
    latest: { npm: "@kilocode/cli" },
  },
  vibe: { command: "vibe", login: "vibe" },
  muse: { login: "muse login" },
  opencode: {
    login: "opencode auth login",
    signIn: { args: ["auth", "list"], parse: parseCredentialCount },
    selfUpdate: ["upgrade"],
  },
  pi: {
    login: "pi auth login <provider>",
    signIn: { args: piAuthCheckArgs, parse: parsePiAuthCheck },
    selfUpdate: ["update", "--self"],
    latest: { npm: "@earendil-works/pi-coding-agent" },
  },
};
