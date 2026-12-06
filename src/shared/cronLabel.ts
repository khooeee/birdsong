/** A cron's name: its title, or else the first line of its prompt. */
export function cronLabel({ title, prompt }: { title?: string; prompt: string }): string {
  if (title?.trim()) return title;
  return prompt.split("\n").find((line) => line.trim())?.trim() ?? "Untitled cron";
}
