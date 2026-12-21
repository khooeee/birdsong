import type { AgentKind } from "./agentKind";
import type { UsagePage } from "./usagePage";

/** Provider dashboards with usage and billing details. */
export const USAGE_PAGES: Partial<Record<AgentKind, UsagePage>> = {
  claude: { url: "https://claude.ai/settings/usage", label: "Manage resets" },
  copilot: { url: "https://github.com/settings/copilot" },
  devin: { url: "https://app.devin.ai/settings/usage" },
  vibe: { url: "https://chat.mistral.ai/code", hint: "Click on user account on bottom left → select Limits" },
};
