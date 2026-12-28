import os from "node:os";
import type { Logger, Tracer } from "@opentelemetry/api";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-proto";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { BatchSpanProcessor, TracerProvider } from "@opentelemetry/sdk-trace";
import { currentPlatform } from "../platform/currentPlatform";

const SCOPE = "birdsong";

/** Send spans and logs in batches to the OTLP/HTTP server at `endpoint`. */
export function startOtlpExport(endpoint: string): { tracer: Tracer; logger: Logger; stop: () => Promise<void> } {
  const resource = resourceFromAttributes({
    "service.name": "birdsong",
    "service.version": currentPlatform.get().version,
    // macOS adds `.local` on some networks; without it the name matches the Mac's CPU and memory metrics.
    "host.name": os.hostname().replace(/\.local$/, ""),
  });
  const traces = new TracerProvider({
    resource,
    spanProcessors: [new BatchSpanProcessor({ exporter: new OTLPTraceExporter({ url: `${endpoint}/v1/traces` }) })],
  });
  const logs = new LoggerProvider({
    resource,
    processors: [new BatchLogRecordProcessor({ exporter: new OTLPLogExporter({ url: `${endpoint}/v1/logs` }) })],
  });
  return {
    tracer: traces.getTracer(SCOPE),
    logger: logs.getLogger(SCOPE),
    stop: async () => {
      // An unreachable server loses what was left to send.
      await Promise.allSettled([traces.shutdown(), logs.shutdown()]);
    },
  };
}
