const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Validate a toolbox or preview URL returned by Daytona before sending credentials to it.
 * Production always requires `https:`; plain `http:` is only accepted for loopback hosts when `apiUrl` is `http:`.
 */
export function assertDaytonaUrl(raw: unknown, kind: "toolbox" | "preview", apiUrl: string): URL {
  if (typeof raw !== "string" || !raw || raw !== raw.trim() || raw.includes("\\") || /[\x00-\x1f\x7f]/.test(raw)) {
    throw new Error(`Daytona returned an invalid ${kind} URL.`);
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`Daytona returned an invalid ${kind} URL.`);
  }
  if (!url.hostname) throw new Error(`Daytona returned an invalid ${kind} URL.`);
  if (url.protocol === "https:") return url;
  if (url.protocol === "http:" && apiUrl.startsWith("http://") && LOOPBACK.has(url.hostname.toLowerCase())) {
    return url;
  }
  throw new Error(`Daytona returned a non-HTTPS ${kind} URL.`);
}
