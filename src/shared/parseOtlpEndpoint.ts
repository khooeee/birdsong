/** `text` as an OTLP/HTTP base address: "" when blank, null when it isn't an address. */
export function parseOtlpEndpoint(text: unknown): string | null {
  if (typeof text !== "string") return null;
  const address = text.trim().replace(/\/+$/, "");
  if (!address) return "";
  const url = /^https?:\/\//i.test(address) ? address : `http://${address}`;
  return URL.canParse(url) ? url : null;
}
