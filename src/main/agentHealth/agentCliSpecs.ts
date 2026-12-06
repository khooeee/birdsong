import type { AgentKind } from "../../shared/agentKind";
import type { AgentCliSpec } from "./AgentCliSpec";
import { parseClaudeAuthStatus } from "./signIn/parseClaudeAuthStatus";
import { parseCredentialCount } from "./signIn/parseCredentialCount";
import { parsePiAuthCheck } from "./signIn/parsePiAuthCheck";
import { parseSignInText } from "./signIn/parseSignInText";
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
    signIn: { args: ["auth", "status"], parse: parseClaudeAuthStatus },
    selfUpdate: ["update"],
  },
  codex: {
    login: "codex login",
    signIn: { args: ["login", "status"], parse: parseSignInText },
    selfUpdate: ["update"],
    latest: { github: "openai/codex" },
  },
  copilot: {
    login: "copilot login",
    selfUpdate: ["update"],
    preferSelfUpdate: true,
    latest: { github: "github/copilot-cli" },
  },
  cursor: {
    login: "agent login",
    signIn: { args: ["status"], parse: parseSignInText },
    selfUpdate: ["update"],
    // The install script downloads one dated build, e.g. 2026.12.04-3564be9.
    latest: { page: "https://cursor.com/install", pattern: /downloads\.cursor\.com\/lab\/(\d{4}\.\d{2}\.\d{2}-[0-9a-f]+)\// },
  },
  devin: { login: "devin auth login", signIn: { args: ["auth", "status"], parse: parseSignInText } },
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
