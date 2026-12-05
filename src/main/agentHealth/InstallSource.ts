import type { LatestSource } from "./LatestSource";

/** Where an agent CLI came from, the command that updates it there, and where its newest version is listed. */
export interface InstallSource {
  /** E.g. "Homebrew cask claude-code", "npm @kilocode/cli", "Standalone install". */
  label: string;
  /** Command and arguments; absent when Birdsong cannot update this install. */
  update?: string[];
  /** Absent when Birdsong cannot tell the newest version for this install. */
  latest?: LatestSource;
}
