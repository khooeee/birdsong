import type { SlashCommand } from "../../shared/session";

/** A command the adapter advertised for this session. */
export function isNativeSlashCommand(text: string, commands: readonly SlashCommand[]): boolean {
  const command = /^\s*\/(\S+)/.exec(text)?.[1];
  return command !== undefined && commands.some((item) => item.name.replace(/^\//, "") === command);
}
