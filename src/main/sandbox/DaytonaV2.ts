import { randomUUID } from "node:crypto";
import { assertDaytonaUrl } from "./assertDaytonaUrl";
import { daytonaHttp, type DaytonaRequestOptions } from "./daytonaHttp";
import type { ExecOptions, ExecResult, SandboxClient, SandboxSocketTarget } from "./SandboxClient";

const DEFAULT_API_URL = "https://api.daytona.com";
const IMAGE_NAME = "birdsong-node22";
const IMAGE_REF = "node:22-bookworm";

interface SandboxRecord {
  id?: string;
  status?: string;
  error?: string;
  toolbox_proxy_url?: string;
  access_token?: string;
  access_token_expires_at?: string;
}

interface LogFrame {
  channel?: string;
  data?: string;
}

interface LogPage {
  frames?: LogFrame[];
  nextCursor?: string;
  eof?: boolean;
}

interface ProcessRecord {
  id?: string;
  state?: string;
  reason?: string;
  exitCode?: number;
  logs?: LogPage;
}

function scopeToolboxUrl(raw: string, id: string, apiUrl: string): string {
  const url = assertDaytonaUrl(raw, "toolbox", apiUrl).toString().replace(/\/$/, "");
  const encoded = encodeURIComponent(id);
  if (url.includes("{sandboxId}") || url.includes("{sandbox_id}")) {
    return url.replaceAll("{sandboxId}", encoded).replaceAll("{sandbox_id}", encoded);
  }
  const pathname = new URL(url).pathname.replace(/\/$/, "");
  return pathname.endsWith(`/${id}`) || pathname.endsWith(`/${encoded}`) ? url : `${url}/${encoded}`;
}

function stdoutFrom(frames?: LogFrame[]): string {
  if (!Array.isArray(frames)) return "";
  return frames.filter((f) => f.channel === "stdout" || f.channel === "pty").map((f) => f.data ?? "").join("");
}

/** Daytona Cloud v2 client (`https://api.daytona.com`). */
export class DaytonaV2 implements SandboxClient {
  readonly label = "Daytona";
  readonly installsGh = true;
  private readonly apiUrl: string;
  private readonly toolboxUrls = new Map<string, string>();
  private readonly tokens = new Map<string, { value: string; expiresAtMs: number }>();

  constructor(private readonly key: string, apiUrl = DEFAULT_API_URL) {
    this.apiUrl = apiUrl.replace(/\/+$/, "");
  }

  private api(path: string, method: string, options: Omit<DaytonaRequestOptions, "token"> = {}) {
    return daytonaHttp.request(`${this.apiUrl}${path}`, method, { ...options, token: this.key });
  }

  private rememberSandbox(id: string, data: SandboxRecord): void {
    if (typeof data.toolbox_proxy_url === "string" && data.toolbox_proxy_url) {
      this.toolboxUrls.set(id, scopeToolboxUrl(data.toolbox_proxy_url, id, this.apiUrl));
    }
    if (typeof data.access_token === "string" && data.access_token) {
      const parsed = data.access_token_expires_at ? Date.parse(data.access_token_expires_at) : NaN;
      this.tokens.set(id, { value: data.access_token, expiresAtMs: Number.isFinite(parsed) ? parsed : Date.now() + 300_000 });
    }
  }

  private async ensureImage(signal?: AbortSignal): Promise<string> {
    const existing = await this.api(`/images/${IMAGE_NAME}`, "GET", { signal, allow404: true });
    let image = existing.status === 200 ? existing.data : null;
    if (!image || image.status === "failed" || image.status === "error") {
      try {
        image = (await this.api("/images", "POST", {
          body: { name: IMAGE_NAME, source: { type: "registry", ref: IMAGE_REF } }, signal,
        })).data;
      } catch (error) {
        const raced = await this.api(`/images/${IMAGE_NAME}`, "GET", { signal, allow404: true });
        if (raced.status !== 200) throw error;
        image = raced.data;
      }
    }
    const imageId = typeof image.id === "string" ? image.id : IMAGE_NAME;
    const deadline = Date.now() + 300_000;
    while (image.status !== "ready") {
      if (image.status === "failed" || image.status === "error") {
        throw new Error(`Daytona could not prepare the Node.js image (${daytonaHttp.errorDetail(image)}).`);
      }
      if (Date.now() >= deadline) throw new Error("Timed out preparing the Daytona Node.js image.");
      const holdMs = Math.min(60_000, Math.max(1000, deadline - Date.now()));
      const res = await this.api(`/images/${daytonaHttp.segment(imageId, "image")}?wait=ready&timeout_ms=${holdMs}`, "GET", {
        signal, timeoutMs: holdMs + 10_000,
      });
      image = res.data;
      if (image.status !== "ready" && image.status !== "failed" && image.status !== "error") {
        await daytonaHttp.pause(1000, signal);
      }
    }
    return imageId;
  }

  async create(repo: string, claude: string, github: string, signal?: AbortSignal): Promise<{ id: string; api: "v2" }> {
    const image = await this.ensureImage(signal);
    const { data } = await this.api("/sandboxes", "POST", {
      headers: { "Idempotency-Key": randomUUID() },
      retry: true,
      timeoutMs: 90_000,
      body: {
        image, user: "node", persistent: true, cpu: 2, memory_mib: 4096, disk_mib: 4096,
        env: { CLAUDE_CODE_OAUTH_TOKEN: claude, ...(github && { GH_TOKEN: github }) },
        labels: { app: "birdsong", repo },
        lifecycle_policy: {
          timeout_seconds: 3600, on_timeout: "delete", idle_expiry_seconds: 600, on_idle_timeout: "stop",
        },
        wait_seconds: 60,
      },
    });
    const record = data as SandboxRecord;
    const id = typeof record.id === "string" ? record.id : "";
    daytonaHttp.segment(id);
    this.rememberSandbox(id, record);
    return { id, api: "v2" };
  }

  async wake(id: string, signal?: AbortSignal): Promise<void> {
    const path = `/sandboxes/${daytonaHttp.segment(id)}`;
    const deadline = Date.now() + 180_000;
    let woke = "";
    for (;;) {
      const { data } = await this.api(path, "GET", { signal });
      const record = data as SandboxRecord;
      this.rememberSandbox(id, record);
      const status = record.status ?? "unknown";
      if (status === "running") return;
      if (status === "failed" || status === "lost" || status === "deleting" || status === "deleted") {
        throw new Error(record.error ? `Daytona sandbox failed: ${record.error}` : `Daytona sandbox is ${status}.`);
      }
      if ((status === "stopped" || status === "paused") && woke !== status) {
        woke = status;
        await this.api(`${path}/${status === "paused" ? "resume" : "start"}`, "POST", { signal });
      } else {
        if (Date.now() >= deadline) throw new Error("Timed out waiting for the Daytona sandbox to start.");
        await daytonaHttp.pause(1000, signal);
      }
    }
  }

  async keep(id: string): Promise<void> {
    const path = `/sandboxes/${daytonaHttp.segment(id)}/lifecycle-policy`;
    const idle = { on_timeout: "stop", idle_expiry_seconds: 600, on_idle_timeout: "stop" };
    try {
      await this.api(path, "PATCH", { body: { timeout_seconds: 86_400, ...idle } });
    } catch {
      await this.api(path, "PATCH", { body: idle });
    }
  }

  async keepAlive(id: string): Promise<void> {
    await this.api(`/sandboxes/${daytonaHttp.segment(id)}/reset-idle-timer`, "POST");
  }

  async remove(id: string): Promise<void> {
    await this.api(`/sandboxes/${daytonaHttp.segment(id)}`, "DELETE", { allow404: true });
    this.toolboxUrls.delete(id);
    this.tokens.delete(id);
  }

  private async toolboxUrl(id: string, signal?: AbortSignal): Promise<string> {
    const cached = this.toolboxUrls.get(id);
    if (cached) return cached;
    const { data } = await this.api(`/sandboxes/${daytonaHttp.segment(id)}`, "GET", { signal });
    this.rememberSandbox(id, data as SandboxRecord);
    const url = this.toolboxUrls.get(id);
    if (!url) throw new Error("Daytona did not return a toolbox URL for this sandbox.");
    return url;
  }

  private async accessToken(id: string, force = false, signal?: AbortSignal): Promise<string> {
    const cached = this.tokens.get(id);
    if (!force && cached && cached.expiresAtMs - Date.now() > 60_000) return cached.value;
    const { data } = await this.api(`/sandboxes/${daytonaHttp.segment(id)}/access-token`, "POST", { body: {}, signal });
    const token = typeof data.access_token === "string" ? data.access_token : "";
    if (!token) throw new Error("Daytona did not return a sandbox access token.");
    const parsed = typeof data.expires_at === "string" ? Date.parse(data.expires_at) : NaN;
    this.tokens.set(id, { value: token, expiresAtMs: Number.isFinite(parsed) ? parsed : Date.now() + 300_000 });
    return token;
  }

  private async toolbox(
    id: string, path: string, method: string, body?: unknown, signal?: AbortSignal, timeoutMs = 45_000,
  ): Promise<Record<string, unknown>> {
    const base = await this.toolboxUrl(id, signal);
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await this.accessToken(id, attempt > 0, signal);
      const { status, data } = await daytonaHttp.request(`${base}${path}`, method, {
        token, body, signal, timeoutMs, allow401: true, retry: false, toolbox: true,
      });
      if (status !== 401) return data;
    }
    throw new Error("Could not authenticate with the Daytona sandbox.");
  }

  async exec(id: string, command: string, { background = false, root = false, signal }: ExecOptions = {}): Promise<ExecResult> {
    const spec = {
      kind: "exec", shellCommand: command, stdin: "closed",
      keepLogs: background ? "none" : "on_exit_ttl", ...(root && { user: "root" }),
    };
    if (background) {
      await this.toolbox(id, "/processes", "POST", spec, signal);
      return { exitCode: 0, stdout: "" };
    }
    const started = (await this.toolbox(id, "/processes?waitMs=30000&logs=text", "POST", spec, signal, 40_000)) as ProcessRecord;
    const procId = daytonaHttp.segment(typeof started.id === "string" ? started.id : "", "process");
    let result: ProcessRecord = started;
    const deadline = Date.now() + 600_000;
    while (result.state !== "terminal" && (!result.reason || result.reason === "timed_out")) {
      if (Date.now() >= deadline) throw new Error("Command timed out in the Daytona sandbox.");
      const holdMs = Math.min(30_000, Math.max(1000, deadline - Date.now()));
      result = (await this.toolbox(id, `/processes/${procId}/wait?timeoutMs=${holdMs}`, "GET", undefined, signal, holdMs + 10_000)) as ProcessRecord;
    }
    let stdout = "";
    if (started.state === "terminal" && started.logs?.eof) stdout = stdoutFrom(started.logs.frames);
    else {
      let cursor: string | undefined;
      for (let page = 0; page < 64; page++) {
        const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
        const data = (await this.toolbox(id, `/processes/${procId}/logs${query}`, "GET", undefined, signal)) as LogPage;
        stdout += stdoutFrom(data.frames);
        if (data.eof || !data.nextCursor || data.nextCursor === cursor || !data.frames?.length) break;
        cursor = data.nextCursor;
      }
    }
    const exitCode = typeof result.exitCode === "number" ? result.exitCode : result.reason === "exited" ? 0 : 1;
    return { exitCode, stdout };
  }

  async socketTarget(id: string, port: number, path: string): Promise<SandboxSocketTarget> {
    const portPath = `/sandboxes/${daytonaHttp.segment(id)}/ports/${port}`;
    await this.api(portPath, "PUT", { body: { public: false } });
    const { data } = await this.api(`${portPath}/preview-url`, "POST");
    return daytonaHttp.previewSocket(data, path, this.apiUrl);
  }
}
