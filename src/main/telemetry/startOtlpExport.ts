import os from "node:os";
import { app } from "electron";
import type { Logger, Meter, Tracer } from "@opentelemetry/api";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-proto";
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-proto";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { MeterProvider, PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";
import { BatchSpanProcessor, TracerProvider } from "@opentelemetry/sdk-trace";

const SCOPE = "birdsong";

/** Send spans, logs and metrics in batches to the OTLP/HTTP server at `endpoint`. */
export function startOtlpExport(endpoint: string): { tracer: Tracer; logger: Logger; meter: Meter; stop: () => Promise<void> } {
  const resource = resourceFromAttributes({
    "service.name": "birdsong",
    "service.version": app.getVersion(),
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
  const metrics = new MeterProvider({
    resource,
    readers: [
      new PeriodicExportingMetricReader({
        exporter: new OTLPMetricExporter({ url: `${endpoint}/v1/metrics` }),
        exportIntervalMillis: 30_000,
      }),
    ],
  });
  return {
    tracer: traces.getTracer(SCOPE),
    logger: logs.getLogger(SCOPE),
    meter: metrics.getMeter(SCOPE),
    stop: async () => {
      // An unreachable server loses what was left to send.
      await Promise.allSettled([traces.shutdown(), logs.shutdown(), metrics.shutdown()]);
    },
  };
}
