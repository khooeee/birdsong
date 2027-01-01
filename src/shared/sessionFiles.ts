/** Files from Finder or the `birdsong` command, to show as editor tabs in the active session. */
export type SessionFiles = {
  sessionId: string;
  paths: string[];
};
