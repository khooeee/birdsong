import type { AgentCliSpec } from "./AgentCliSpec";
import { parseSignInText } from "./signIn/parseSignInText";

export const grokBuildCliSpec: AgentCliSpec = {
  login: "grok login",
  signIn: { args: ["whoami"], parse: parseSignInText },
  selfUpdate: ["update"],
  latest: { page: "https://x.ai/cli/unified/latest", pattern: /^\s*(\d+\.\d+\.\d+(?:-[\w.-]+)?)\s*$/ },
};
