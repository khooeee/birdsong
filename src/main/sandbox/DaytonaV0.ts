import { randomUUID } from "node:crypto";
import { assertDaytonaUrl } from "./assertDaytonaUrl";
import { daytonaHttp, type DaytonaRequestOptions } from "./daytonaHttp";
import type { ExecOptions, ExecResult, SandboxClient, SandboxSocketTarget } from "./SandboxClient";

const DEFAULT_API_URL = "https://app.daytona.io/api";
const DOCKERFILE = [
  "FROM node:22-bookworm",
  "RUN apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends gh && rm -rf /var/lib/apt/lists/*",
  "USER node",
  "WORKDIR /home/node",
].join("\n") + "\n";

interface V0Sandbox {
  id?: string;
  state?: string;
  errorReason?: string;
  recoverable?: boolean;
  toolboxProxyUrl?: string;
}

function singleQuote(text: string): string {
  return `'${text.replace(/'/g, "'\\''")}'`;
}

/** Daytona Cloud v0 client (`https://app.daytona.io/api`). */
export class DaytonaV0 implements SandboxClient {
  readonly label = "Daytona";
  // `gh` is installed in the sandbox image because Daytona v0 exec does not switch users to root.
  readonly installsGh = false;
  private readonly apiUrl: string;
  private readonly toolboxUrls = new Map<string, string>();

  constructor(private readonly key: string, apiUrl = DEFAULT_API_URL) {
    this.apiUrl = apiUrl.replace(/\/+$/, "");
  }

  private async request(url: string, method: string, options: Omit<DaytonaRequestOptions, "token"> = {}) {
    return (await daytonaHttp.request(url, method, { ...options, token: this.key })).data;
  }

  private rememberToolbox(id: string, raw?: unknown): void {
    if (typeof raw === "string" && raw) {
      const validated = assertDaytonaUrl(raw, "toolbox", this.apiUrl).toString().replace(/\/+$/, "");
      this.toolboxUrls.set(id, `${validated}/${daytonaHttp.segment(id)}`);
    }
  }

  async create(repo: string, claude: string, github: string): Promise<{ id: string; api: "v0" }> {
    const slug = repo.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "repo";
    const data = (await this.request(`${this.apiUrl}/sandbox`, "POST", {
      body: {
        name: `birdsong-${slug}-${randomUUID().slice(0, 8)}`,
        user: "node",
        public: false,
        cpu: 2,
        memory: 4,
        disk: 4,
        autoStopInterval: 15,
        autoDeleteInterval: 60,
        env: { CLAUDE_CODE_OAUTH_TOKEN: claude, ...(github && { GH_TOKEN: github }) },
        labels: { app: "birdsong", repo },
        buildInfo: { dockerfileContent: DOCKERFILE },
      },
    })) as V0Sandbox;
    const id = typeof data.id === "string" ? data.id : "";
    daytonaHttp.segment(id);
    this.rememberToolbox(id, data.toolboxProxyUrl);
    return { id, api: "v0" };
  }

  async wake(id: string, signal?: AbortSignal): Promise<void> {
    const url = `${this.apiUrl}/sandbox/${daytonaHttp.segment(id)}`;
    const deadline = Date.now() + 300_000;
    let woke = "";
    let recovered = false;
    for (;;) {
      const data = (await this.request(url, "GET", { signal })) as V0Sandbox;
      this.rememberToolbox(id, data.toolboxProxyUrl);
      const state = data.state ?? "unknown";
      if (state === "started") return;
      if (state === "build_failed" || state === "destroyed" || state === "destroying") {
        throw new Error(data.errorReason || `Daytona sandbox is ${state}.`);
      }
      if (state === "error") {
        if (data.recoverable && !recovered) {
          recovered = true;
          await this.request(`${url}/recover`, "POST", { signal });
          continue;
        }
        throw new Error(data.errorReason || "Daytona sandbox failed to start.");
      }
      if ((state === "stopped" || state === "archived" || state === "paused") && woke !== state) {
        woke = state;
        await this.request(`${url}/start`, "POST", { signal });
      } else {
        if (Date.now() >= deadline) throw new Error("Timed out waiting for the Daytona sandbox to start.");
        await daytonaHttp.pause(1000, signal);
      }
    }
  }

  async keep(id: string): Promise<void> {
    await this.request(`${this.apiUrl}/sandbox/${daytonaHttp.segment(id)}/autodelete/-1`, "POST");
  }

  async keepAlive(id: string): Promise<void> {
    await this.request(`${this.apiUrl}/sandbox/${daytonaHttp.segment(id)}/last-activity`, "POST");
  }

  async remove(id: string): Promise<void> {
    await this.request(`${this.apiUrl}/sandbox/${daytonaHttp.segment(id)}`, "DELETE", { allow404: true });
    this.toolboxUrls.delete(id);
  }

  private async toolboxBase(id: string, signal?: AbortSignal): Promise<string> {
    const cached = this.toolboxUrls.get(id);
    if (cached) return cached;
    const data = (await this.request(`${this.apiUrl}/sandbox/${daytonaHttp.segment(id)}`, "GET", { signal })) as V0Sandbox;
    this.rememberToolbox(id, data.toolboxProxyUrl);
    if (!this.toolboxUrls.has(id)) {
      const proxy = await this.request(`${this.apiUrl}/sandbox/${daytonaHttp.segment(id)}/toolbox-proxy-url`, "GET", { signal });
      this.rememberToolbox(id, proxy.url);
    }
    const resolved = this.toolboxUrls.get(id);
    if (!resolved) throw new Error("Daytona did not return a toolbox URL for this sandbox.");
    return resolved;
  }

  async exec(id: string, command: string, { background = false, signal }: ExecOptions = {}): Promise<ExecResult> {
    const base = await this.toolboxBase(id, signal);
    const wrapped = background ? `nohup sh -c ${singleQuote(command)} >/dev/null 2>&1 </dev/null &` : command;
    const timeout = background ? 30 : 120;
    const data = await this.request(`${base}/process/execute`, "POST", {
      body: { command: wrapped, timeout }, signal, timeoutMs: (timeout + 15) * 1000, retry: false, toolbox: true,
    });
    const exitCode = typeof data.exitCode === "number" ? data.exitCode : typeof data.code === "number" ? data.code : 0;
    return { exitCode, stdout: typeof data.result === "string" ? data.result : "" };
  }

  async socketTarget(id: string, port: number, path: string): Promise<SandboxSocketTarget> {
    const data = await this.request(`${this.apiUrl}/sandbox/${daytonaHttp.segment(id)}/ports/${port}/preview-url`, "GET");
    return daytonaHttp.previewSocket(data, path, this.apiUrl);
  }
}
