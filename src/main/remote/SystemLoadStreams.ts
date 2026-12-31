import { setTimeout as sleep } from "node:timers/promises";
import type { SystemLoad } from "../../shared/systemLoad";
import type { SseStream } from "./SseStream";

/** Slower than on the desktop, to go easy on the phone's battery. */
const EVERY_MS = 5_000;

/** Sends this computer's CPU and memory use to the phones that show the session list, and rests while none does. */
export class SystemLoadStreams {
  private readonly streams = new Set<SseStream>();
  private running = false;

  constructor(private readonly read: () => Promise<SystemLoad>) {}

  add(stream: SseStream): void {
    this.streams.add(stream);
    if (!this.running) void this.run();
  }

  remove(stream: SseStream): void {
    this.streams.delete(stream);
  }

  private async run(): Promise<void> {
    this.running = true;
    while (this.streams.size) {
      try {
        const load = await this.read();
        for (const stream of this.streams) stream.send("systemLoad", load);
      } catch (error) {
        console.warn("[remote] Could not read CPU and memory use:", error);
        break;
      }
      await sleep(EVERY_MS, undefined, { ref: false });
    }
    // A failed read stops here, and the next phone to connect tries again.
    this.running = false;
  }
}
