import type { IncomingMessage, ServerResponse } from "node:http";
import { agentUpdateStatus } from "../agentHealth/agentUpdateStatus";
import { SseStream } from "./SseStream";

/** `GET /agent-health/events`: agent CLI updates now, then on every start and finish. */
export class AgentUpdateStreams {
  private streams = new Set<SseStream>();

  constructor() {
    agentUpdateStatus.subscribe(() => this.broadcast());
  }

  open(req: IncomingMessage, res: ServerResponse): void {
    const stream = new SseStream(req, res, () => this.streams.delete(stream));
    this.streams.add(stream);
    stream.send("agentUpdates", agentUpdateStatus.snapshot());
  }

  closeAll(): void {
    for (const stream of this.streams) stream.close();
  }

  private broadcast(): void {
    if (this.streams.size === 0) return;
    const updates = agentUpdateStatus.snapshot();
    for (const stream of this.streams) stream.send("agentUpdates", updates);
  }
}
