/** Files from Finder or the `birdsong` command, to show as editor tabs in the Home session. */
export type HomeFiles = {
  sessionId: string;
  /** Absolute file paths, in the order they were opened. */
  paths: string[];
};
