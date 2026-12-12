import type { CronInput } from "./cronInput";

/** The name shown in the cron list and failure alerts. */
export function cronLabel({ title, workflow, prompt }: Pick<CronInput, "title" | "workflow" | "prompt">): string {
  if (title?.trim()) return title;
  return workflow?.trim() || prompt?.split("\n").find((line) => line.trim())?.trim() || "Untitled cron";
}
