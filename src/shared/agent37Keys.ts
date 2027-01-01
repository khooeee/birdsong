/** Values are write-only from Settings. An empty string clears a saved value. */
export type Agent37Keys = Partial<Record<"api" | "claude" | "github", string>>;
