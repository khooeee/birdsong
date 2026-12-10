import { getAppSettings } from "../appSettings";
import { startOtlpExport } from "./startOtlpExport";

/** How long quitting waits for the last spans to reach the server. */
const STOP_WAIT_MS = 1500;

/** The running OTLP export, kept in step with the address in Settings. */
class Telemetry {
  private endpoint = "";
  private running: ReturnType<typeof startOtlpExport> | null = null;

  /** Where to record spans and logs; null while Settings has no address. */
  current(): ReturnType<typeof startOtlpExport> | null {
    const { otlpEndpoint } = getAppSettings();
    if (otlpEndpoint !== this.endpoint) {
      void this.stop();
      this.endpoint = otlpEndpoint;
      this.running = otlpEndpoint ? startOtlpExport(otlpEndpoint) : null;
    }
    return this.running;
  }

  /** Send what is left. */
  async stop(): Promise<void> {
    const stopped = this.running?.stop();
    this.running = null;
    this.endpoint = "";
    if (!stopped) return;
    await Promise.race([stopped, new Promise((resolve) => setTimeout(resolve, STOP_WAIT_MS))]);
  }
}

export const telemetry = new Telemetry();
