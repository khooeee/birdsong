import type * as acp from "@agentclientprotocol/sdk/unstable";

/** Find the agent's own planning mode, including URI-valued choices such as Copilot's. */
export function planModeOption(options: acp.SessionConfigOption[]) {
  for (const option of options) {
    if (option.type !== "select") continue;
    if (option.category !== "mode" && option.id !== "mode" && option.id !== "collaboration_mode") continue;
    const choices = option.options.flatMap((entry) => "group" in entry ? entry.options : [entry]);
    const plan = choices.find(({ name, value }) =>
      /^(plan|plan mode)$/i.test(name.trim()) || /(^|#)plan$/i.test(value),
    );
    const other = plan && choices.filter(({ value }) => value !== plan.value);
    if (plan && other?.length) return { option, plan, other };
  }
  return null;
}
