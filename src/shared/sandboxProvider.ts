export type SandboxProvider = "agent37" | "daytona";

/** Display name for a sandbox provider; saved sessions without one belong to Agent 37. */
export function sandboxProviderLabel(provider?: SandboxProvider): string {
  return provider === "daytona" ? "Daytona" : "Agent 37";
}
