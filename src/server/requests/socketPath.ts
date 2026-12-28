import { homedir } from "node:os";
import { join } from "node:path";

/** Beside `control.json`, whose token agents and scripts have; pairing links and keys must not be open to them all. */
export const socketPath = join(homedir(), ".birdsong", "server.sock");
