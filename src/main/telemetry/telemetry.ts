import { getAppSettings } from "../appSettings";
import type { startOtlpExport } from "./startOtlpExport";

/** How long quitting waits for the last spans to reach the server. */
const STOP_WAIT_MS = 1500;

type Export = ReturnType<typeof startOtlpExport>;

/** The running OTLP export, kept in step with the address in Settings. */
class Telemetry {
  private endpoint = "";
  private running: Export | null = null;
  private starting = 0;

  /** Where to record spans and logs; null while Settings has no address. */
  current(): Export | null {
    const { otlpEndpoint } = getAppSettings();
    if (otlpEndpoint !== this.endpoint) {
      void this.stop();
      this.endpoint = otlpEndpoint;
      this.running = null;
      if (otlpEndpoint) void this.start(otlpEndpoint);
    }
    return this.running;
  }

  private async start(endpoint: string): Promise<void> {
    const seq = ++this.starting;
    const { startOtlpExport } = await import("./startOtlpExport");
    if (seq !== this.starting || this.endpoint !== endpoint) return;
    this.running = startOtlpExport(endpoint);
  }

  /** The running export, waiting for one that is still starting; null while Settings has no address. */
  async ready(): Promise<Export | null> {
    this.current();
    // `start` is fire-and-forget, so poll briefly for it to land rather than drop early measurements.
    for (let i = 0; i < 50 && !this.running && this.endpoint; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    return this.running;
  }

  /** Send what is left. */
  async stop(): Promise<void> {
    this.starting += 1;
    const stopped = this.running?.stop();
    this.running = null;
    this.endpoint = "";
    if (!stopped) return;
    await Promise.race([stopped, new Promise((resolve) => setTimeout(resolve, STOP_WAIT_MS))]);
  }
}

export const telemetry = new Telemetry();
