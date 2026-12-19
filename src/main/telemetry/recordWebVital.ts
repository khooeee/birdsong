import type { Histogram, Meter } from "@opentelemetry/api";
import { isRecord } from "../../shared/isRecord";
import type { WebVital } from "../../shared/webVital";
import { telemetry } from "./telemetry";

/** Interactions at or above this take a trace span as well as a metric point. Matches INP's poor threshold. */
const SLOW_INTERACTION_MS = 200;

const KINDS = new Set(["interaction", "longtask", "layout-shift", "startup", "moment"]);

type Instruments = {
  interaction: Histogram;
  longtask: Histogram;
  layoutShift: Histogram;
  startup: Histogram;
  moment: Histogram;
};

let cachedFor: Meter | null = null;
let cached: Instruments | null = null;

function instruments(meter: Meter): Instruments {
  if (cachedFor === meter && cached) return cached;
  cachedFor = meter;
  cached = {
    interaction: meter.createHistogram("birdsong.web.interaction.duration", { unit: "ms" }),
    longtask: meter.createHistogram("birdsong.web.longtask.duration", { unit: "ms" }),
    layoutShift: meter.createHistogram("birdsong.web.layout_shift.value", { unit: "1" }),
    startup: meter.createHistogram("birdsong.web.startup.duration", { unit: "ms" }),
    moment: meter.createHistogram("birdsong.web.moment.duration", { unit: "ms" }),
  };
  return cached;
}

function parse(raw: unknown): WebVital | null {
  if (!isRecord(raw) || typeof raw.kind !== "string" || !KINDS.has(raw.kind)) return null;
  if (typeof raw.name !== "string" || !raw.name || raw.name.length > 64) return null;
  if (typeof raw.durationMs !== "number" || !Number.isFinite(raw.durationMs) || raw.durationMs < 0) return null;
  const vital: WebVital = { kind: raw.kind as WebVital["kind"], name: raw.name, durationMs: raw.durationMs };
  if (typeof raw.value === "number" && Number.isFinite(raw.value) && raw.value >= 0) vital.value = raw.value;
  if (typeof raw.target === "string" && raw.target) vital.target = raw.target.slice(0, 64);
  if (typeof raw.attribution === "string" && raw.attribution) vital.attribution = raw.attribution.slice(0, 128);
  if (typeof raw.startEpochMs === "number" && Number.isFinite(raw.startEpochMs)) vital.startEpochMs = raw.startEpochMs;
  return vital;
}

/** Record one renderer measurement as a metric, plus a span when an interaction was slow. Drops all when off. */
export async function recordWebVital(raw: unknown): Promise<void> {
  const vital = parse(raw);
  if (!vital) return;
  const current = await telemetry.ready();
  if (!current) return;
  const metrics = instruments(current.meter);
  switch (vital.kind) {
    case "interaction": {
      const attributes = { "interaction.type": vital.name, ...(vital.target ? { "interaction.target": vital.target } : {}) };
      metrics.interaction.record(vital.durationMs, attributes);
      if (vital.durationMs >= SLOW_INTERACTION_MS && vital.startEpochMs) {
        const span = current.tracer.startSpan(`web.interaction ${vital.name}`, {
          startTime: vital.startEpochMs,
          attributes: {
            ...attributes,
            "interaction.duration_ms": vital.durationMs,
            ...(vital.attribution ? { "interaction.attribution": vital.attribution } : {}),
          },
        });
        span.end(vital.startEpochMs + vital.durationMs);
      }
      return;
    }
    case "longtask":
      metrics.longtask.record(vital.durationMs, vital.attribution ? { "longtask.attribution": vital.attribution } : {});
      return;
    case "layout-shift":
      if (vital.value !== undefined) metrics.layoutShift.record(vital.value);
      return;
    case "startup":
      metrics.startup.record(vital.durationMs, { "startup.paint": vital.name });
      return;
    case "moment":
      metrics.moment.record(vital.durationMs, { "moment.name": vital.name });
      return;
  }
}
