import type { AgentKind } from "../../shared/agentKind";
import type { SessionConfigSelect } from "../../shared/sessionConfigSelect";

type Choice = { name: string; description: string };

const STANDARD: Choice = { name: "Standard", description: "Normal usage" };

/** What each speed is called and costs. The adapters' own texts leave out the cost, or give one speedup for every model. */
const CHOICES: Partial<Record<AgentKind, Record<string, Choice>>> = {
  codex: {
    off: STANDARD,
    fast: { name: "Fast", description: "Uses your limits sooner" },
    ultrafast: { name: "Ultrafast", description: "Uses your limits soonest" },
  },
  claude: {
    off: STANDARD,
    on: { name: "Fast", description: "Uses paid credits, not your plan" },
  },
};

/** An agent's `speed` select with the same names for every agent: Claude calls its speeds Fast mode Off and On. */
export function speedOption(option: SessionConfigSelect, agent: AgentKind): SessionConfigSelect {
  const known = CHOICES[agent];
  if (!known) return option;
  // Claude adds why the account can't use Fast: "Faster responses on supported models — not available on the free plan".
  const blocked = agent === "claude" ? option.description?.split(" — ")[1] : undefined;
  const rename = <T extends { value: string }>(choice: T): T => {
    const text = known[choice.value];
    if (!text) return choice;
    return { ...choice, ...text, ...(blocked && choice.value !== "off" ? { description: blocked.replace(/^./, (first) => first.toUpperCase()) } : {}) };
  };
  return {
    ...option,
    name: "Speed",
    options: option.options.map((entry) =>
      "group" in entry ? { ...entry, options: entry.options.map(rename) } : rename(entry)) as typeof option.options,
  };
}
