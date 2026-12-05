/** Where an agent CLI came from, and the command that updates it there. */
export interface InstallSource {
  /** E.g. "Homebrew cask claude-code", "npm @kilocode/cli", "Standalone install". */
  label: string;
  /** Command and arguments; absent when Birdsong cannot update this install. */
  update?: string[];
}
