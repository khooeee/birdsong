import { basename } from "node:path";

/** A command as a person would type it: `brew upgrade --cask codex`, not `/opt/homebrew/bin/brew …`. */
export function commandLine([command, ...args]: string[]): string {
  return [basename(command ?? ""), ...args].join(" ");
}
