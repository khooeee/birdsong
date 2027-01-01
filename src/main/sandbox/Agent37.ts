import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import type { ExecOptions, ExecResult, SandboxClient, SandboxSocketTarget } from "./SandboxClient";

function instance(id: string) {
  if (!/^[a-z0-9]+$/.test(id)) throw new Error("Invalid Agent 37 instance ID.");
  return "/" + id;
}

export class Agent37 implements SandboxClient {
  readonly label = "Agent 37";
  readonly installsGh = true;

  constructor(private readonly key: string) {}

  private async request(path: string, method: string, body?: unknown, stop?: AbortSignal) {
    const exec = path.endsWith("/exec");
    const host = exec ? "sandbox.agent37.app" : "api.agent37.com";
    const headers = new Headers({ "Content-Type": "application/json" });
    if (exec) headers.set("X-Agent37-Key", this.key);
    else headers.set("Authorization", "Bearer " + this.key);
    if (!path) headers.set("Idempotency-Key", randomUUID());
    for (let attempt = 0; ; attempt++) {
      let res: Response;
      const timeout = AbortSignal.timeout(120_000);
      try {
        res = await fetch(`https://${host}/v1/instances${path}`, {
          method, headers, redirect: "error", signal: stop ? AbortSignal.any([stop, timeout]) : timeout,
          body: JSON.stringify(body),
        });
      } catch {
        if (stop?.aborted) throw new Error("Session closed");
        if (!path && !attempt) continue;
        throw new Error("Could not reach Agent 37. Check your connection and try again.");
      }
      if (method === "DELETE" && res.status === 404) return { deleted: true };
      const data = await res.json();
      if (res.ok) return data;
      if (data.error?.code === "try_again" && [409, 503].includes(res.status) && attempt < 8) {
        await delay(Math.min(5000, 500 * 2 ** attempt), undefined, { signal: stop });
        continue;
      }
      if (res.status === 401) throw new Error("Check your Agent 37 API key in Settings → Sandbox.");
      if (res.status === 402) throw new Error("Check your Agent 37 balance.");
      throw new Error(`Agent 37 returned ${res.status} (${data.error?.code ?? "request failed"}).`);
    }
  }

  async create(repo: string, claude: string, github: string): Promise<{ id: string }> {
    const data = await this.request("", "POST", {
      template: "agent37-claude-code", resources: { cpu: 2, memory: 4, disk: 4 },
      name: "Birdsong · " + repo, auto_sleep: true, idle_timeout_seconds: 300,
      // Recover from an interrupted setup, even if the Mac never gets the id.
      auto_delete_seconds: 3600,
      env: { CLAUDE_CODE_OAUTH_TOKEN: claude, ...(github && { GH_TOKEN: github }) },
    });
    instance(data.id);
    return { id: data.id };
  }

  async keep(id: string) {
    await this.request(instance(id), "PATCH", { auto_delete_seconds: null });
  }

  async remove(id: string) {
    const data = await this.request(instance(id), "DELETE");
    if (!data.deleted) throw new Error("Agent 37 did not confirm sandbox deletion.");
  }

  async exec(
    id: string, command: string,
    { background = false, root = false, signal }: ExecOptions = {},
  ): Promise<ExecResult> {
    const data = await this.request(
      instance(id) + "/exec", "POST", { command, background, ...(root && { user: "root" }) }, signal,
    );
    return { exitCode: typeof data.exit_code === "number" ? data.exit_code : 0, stdout: data.stdout ?? "" };
  }

  async socketTarget(id: string, port: number, path: string): Promise<SandboxSocketTarget> {
    instance(id);
    return { url: `wss://${id}-${port}.agent37.app${path}`, headers: { "X-Agent37-Key": this.key } };
  }
}
