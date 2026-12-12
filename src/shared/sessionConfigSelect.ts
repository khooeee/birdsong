import type { SessionConfigOption } from "@agentclientprotocol/sdk/unstable";

export type SessionConfigSelect = Extract<SessionConfigOption, { type: "select" }>;

/** The choices a picker offers, whether the agent grouped them or listed them directly. */
export function configChoices(option: SessionConfigSelect) {
  return option.options.flatMap((entry) => "group" in entry ? entry.options : [entry]);
}
