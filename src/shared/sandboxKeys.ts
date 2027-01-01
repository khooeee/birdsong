/** Values are write-only from Settings. An empty string clears a saved value. */
export type SandboxKeys = Partial<Record<"api" | "daytona" | "claude" | "github", string>>;

/** Presence flags for each sandbox key; values never leave the main process. */
export type SandboxKeyInfo = Record<keyof SandboxKeys, boolean>;
