import type { AgentSignIn } from "../../shared/agentSignIn";
import type { CliRun } from "../shellEnv/CliRun";
import type { LatestSource } from "./LatestSource";

/** How Birdsong checks and updates one agent's own CLI. */
export interface AgentCliSpec {
  /** The CLI to check when it is not the one the ACP adapter runs (Mistral Vibe's adapter is `vibe-acp`). */
  command?: string;
  /** Run in a terminal to sign in. */
  login: string;
  /** The CLI's own sign-in status command and how to read it; absent when it has none. */
  signIn?: {
    /** Undefined when there is nothing to check yet. */
    args: string[] | (() => Promise<string[] | undefined>);
    parse: (run: CliRun) => AgentSignIn;
    /** A second status command for the earliest date the login could end, when the first gives only the last. */
    endsFrom?: { args: string[]; parse: (run: CliRun) => number | undefined };
  };
  /** Arguments that make the CLI update itself without a prompt, for installs no package manager owns. */
  selfUpdate?: string[];
  /** Use `selfUpdate` under Homebrew too: the CLI replaces itself and its cask lags behind. */
  preferSelfUpdate?: boolean;
  /** Where the release `selfUpdate` installs is listed; package-manager installs check their own registry. */
  latest?: LatestSource;
}
