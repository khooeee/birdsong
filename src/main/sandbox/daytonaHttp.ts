import { setTimeout as delay } from "node:timers/promises";
import { assertDaytonaUrl } from "./assertDaytonaUrl";
import type { SandboxSocketTarget } from "./SandboxClient";

const RETRY_STATUSES = new Set([429, 502, 503, 504]);

export interface DaytonaRequestOptions {
  token: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  allow404?: boolean;
  allow401?: boolean;
  retry?: boolean;
  /** Distinguish sandbox-toolbox failures from control-plane calls. */
  toolbox?: boolean;
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function errorDetail(data: Record<string, unknown>): string {
  const code = typeof data.code === "string" ? data.code : undefined;
  const message = typeof data.message === "string" ? data.message : typeof data.error === "string" ? data.error : undefined;
  return message || code || "request failed";
}

async function pause(ms: number, stop?: AbortSignal): Promise<void> {
  try {
    await delay(ms, undefined, { signal: stop });
  } catch {
    throw new Error("Session closed");
  }
}

/** Shared HTTP, retry, validation and preview-URL helpers for Daytona v2 and v0 clients. */
export const daytonaHttp = {
  errorDetail,
  pause,

  segment(id: string, what = "sandbox"): string {
    if (!id || id === "." || id === ".." || /[\s/\\]/.test(id)) throw new Error(`Invalid Daytona ${what} ID.`);
    return encodeURIComponent(id);
  },

  async request(
    url: string,
    method: string,
    {
      token,
      body,
      headers: extra,
      signal,
      timeoutMs = 120_000,
      allow404 = false,
      allow401 = false,
      retry = method === "GET",
      toolbox = false,
    }: DaytonaRequestOptions,
  ): Promise<{ status: number; data: Record<string, unknown> }> {
    const headers = new Headers({ Authorization: `Bearer ${token}`, Accept: "application/json", ...extra });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    for (let attempt = 0; ; attempt++) {
      const timeout = AbortSignal.timeout(timeoutMs);
      let res: Response;
      try {
        res = await fetch(url, {
          method, headers, redirect: "error",
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
          body: body === undefined ? undefined : JSON.stringify(body),
        });
      } catch {
        if (signal?.aborted) throw new Error("Session closed");
        if (retry && attempt < 2) { await pause(500 * 2 ** attempt, signal); continue; }
        throw new Error(toolbox
          ? "Could not reach the Daytona sandbox."
          : "Could not reach Daytona. Check your connection and try again.");
      }
      if (allow404 && res.status === 404) return { status: 404, data: {} };
      const data = await readJson(res);
      if (res.ok) return { status: res.status, data };
      if (allow401 && res.status === 401) return { status: 401, data };
      if (!toolbox && RETRY_STATUSES.has(res.status) && attempt < 5) {
        await pause(Math.min(5000, 500 * 2 ** attempt), signal);
        continue;
      }
      if (res.status === 401 || res.status === 403) {
        throw new Error("Check your Daytona API key in Settings → Sandbox.");
      }
      if (!toolbox && res.status === 402) throw new Error("Check your Daytona billing or balance.");
      throw new Error(`Daytona${toolbox ? " sandbox" : ""} returned ${res.status} (${errorDetail(data)}).`);
    }
  },

  previewSocket(data: Record<string, unknown>, path: string, apiUrl: string): SandboxSocketTarget {
    const url = assertDaytonaUrl(data.url, "preview", apiUrl);
    const token = typeof data.token === "string" ? data.token : "";
    if (!token) throw new Error("Daytona did not return a preview token.");
    url.protocol = url.protocol === "http:" ? "ws:" : "wss:";
    url.pathname = path;
    return { url: url.toString(), headers: { "X-Daytona-Preview-Token": token } };
  },
};
