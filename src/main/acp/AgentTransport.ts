import type { Readable, Writable } from "node:stream";

/** An adapter process here or its private stream in a sandbox. */
export interface AgentTransport {
  stdin: Writable;
  stdout: Readable;
  pid?: number;
  kill(): void;
}
