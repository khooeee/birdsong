import type { AgentKind } from "./agentKind";
import type { AgentSignIn } from "./agentSignIn";

/** One agent's CLI on this computer: install, versions, sign-in and how to update it. */
export interface AgentHealth {
  agent: AgentKind;
  name: string;
  /** Absolute path of the CLI on the shell's PATH; absent when it is not installed. */
  path?: string;
  /** How the CLI was installed, e.g. "Homebrew cask claude-code". */
  source?: string;
  version?: string;
  /** Latest version from the detected release source, when available. */
  latestVersion?: string;
  /** The oldest version this Birdsong supports; present only when the installed one is older. */
  requiredVersion?: string;
  /** Absent when the installed and latest versions could not be compared. */
  updateAvailable?: boolean;
  /** Version of the ACP adapter bundled with Birdsong, for agents that use one. */
  adapterVersion?: string;
  signIn: AgentSignIn;
  /** What Update runs; absent when Birdsong cannot update this install. */
  updateCommand?: string;
  /** Run in a terminal to sign in. */
  loginCommand: string;
}
