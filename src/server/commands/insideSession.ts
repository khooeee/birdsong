const MARK = "BIRDSONG_SERVER_PID";

/** Tells commands typed in a terminal from those run by a session's agent or `!` prompt, which end with the server. */
export const insideSession = {
  /** Sessions inherit this from the server. */
  mark(): void {
    process.env[MARK] = String(process.pid);
  },

  /** For commands that have more to do once the server has stopped. */
  refuse(): void {
    if (process.env[MARK]) throw new Error("Run this in a terminal outside Birdsong. It stops the server, and this session with it.");
  },
};
