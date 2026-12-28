/** Runs `birdsong-server` in the background: it starts with the computer, and again after a crash. */
export interface Service {
  installed(): boolean;
  /** Install or update it, and start it. `command` is what it runs. */
  install(command: string[]): Promise<void>;
  /** Start it again after `birdsong-server stop`. */
  start(): Promise<void>;
  /** Stop it, if it runs, and uninstall it. */
  remove(): Promise<void>;
  /** When it starts, to finish "It starts …". */
  startsWhen: string;
  /** Command that shows what the server printed. */
  logCommand: string;
}
