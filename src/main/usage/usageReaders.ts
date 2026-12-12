import type { AgentKind } from "../../shared/agentKind";
import { readAntigravityUsage } from "./antigravity/readAntigravityUsage";
import { readClaudeUsage } from "./claude/readClaudeUsage";
import { readCodexUsage } from "./codex/readCodexUsage";
import { readCopilotUsage } from "./copilot/readCopilotUsage";
import { readDevinUsage } from "./devin/readDevinUsage";
import { readGrokUsage } from "./grok/readGrokUsage";
import { readKiloUsage } from "./kilo/readKiloUsage";
import { readMuseUsage } from "./muse/readMuseUsage";
import { readOpencodeUsage } from "./opencode/readOpencodeUsage";
import { readVibeUsage } from "./vibe/readVibeUsage";
import type { UsageReading } from "./UsageReading";

/** Agents that report their own usage through their CLI, without Birdsong touching credentials. */
export const USAGE_READERS: Partial<Record<AgentKind, () => Promise<UsageReading>>> = {
  antigravity: readAntigravityUsage,
  claude: readClaudeUsage,
  codex: readCodexUsage,
  copilot: readCopilotUsage,
  devin: readDevinUsage,
  grok: readGrokUsage,
  kilo: readKiloUsage,
  muse: readMuseUsage,
  opencode: readOpencodeUsage,
  vibe: readVibeUsage,
};
