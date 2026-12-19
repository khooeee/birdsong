/** One renderer performance measurement, sent to main for OpenTelemetry export. No text, values or file contents. */
export type WebVital = {
  kind: "interaction" | "longtask" | "layout-shift" | "startup" | "moment";
  /** Interaction type (`click`), moment name (`session-switch`) or paint name (`first-contentful-paint`). */
  name: string;
  /** Interaction, long task, moment or startup duration in milliseconds. */
  durationMs: number;
  /** Layout shift score for `layout-shift`; absent otherwise. */
  value?: number;
  /** Control kind only, such as `button` or `input[type=text]`; never its label, text or value. */
  target?: string;
  /** Long task attribution name, such as `self.requestAnimationFrame`, when the browser reports one. */
  attribution?: string;
  /** Epoch milliseconds when the measured work started, so main can place a span at the right time. */
  startEpochMs?: number;
};
