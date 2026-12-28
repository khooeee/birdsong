/** One `birdsong-server` command. */
export interface Command {
  /** Its arguments, as the help shows them. */
  usage: string;
  help: string;
  /** Throws an Error with a message for the user. */
  run(args: string[]): Promise<void>;
}
