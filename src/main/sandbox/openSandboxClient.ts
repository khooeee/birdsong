import { createHash } from "node:crypto";
import type { Session } from "../../shared/session";
import { Agent37 } from "./Agent37";
import { DaytonaV0 } from "./DaytonaV0";
import { DaytonaV2 } from "./DaytonaV2";
import type { SandboxClient } from "./SandboxClient";
import { sandboxKeys } from "./sandboxKeys";

type Sandbox = NonNullable<Session["sandbox"]>;

const detectedApi = new Map<string, "v0" | "v2">();

async function probe(url: string, key: string, signal?: AbortSignal): Promise<"ok" | "unauthorized" | "other"> {
  const timeout = AbortSignal.timeout(15_000);
  const res = await fetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
    redirect: "error",
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  await res.body?.cancel().catch(() => undefined);
  if (res.ok) return "ok";
  return res.status === 401 || res.status === 403 ? "unauthorized" : "other";
}

/** Detect whether a Daytona API key belongs to Daytona Cloud v2 (api.daytona.com) or v0 (app.daytona.io). */
async function detectDaytonaApi(key: string, signal?: AbortSignal): Promise<"v0" | "v2"> {
  const fingerprint = createHash("sha256").update(key).digest("hex");
  const cached = detectedApi.get(fingerprint);
  if (cached) return cached;
  try {
    const v2 = await probe("https://api.daytona.com/sandboxes?limit=1", key, signal);
    if (v2 === "ok") {
      detectedApi.set(fingerprint, "v2");
      return "v2";
    }
    const v0 = await probe("https://app.daytona.io/api/sandbox?limit=1", key, signal);
    if (v0 === "ok") {
      detectedApi.set(fingerprint, "v0");
      return "v0";
    }
    if (v2 === "unauthorized" && v0 === "unauthorized") {
      throw new Error("Check your Daytona API key in Settings → Sandbox.");
    }
    throw new Error("Could not verify your Daytona API key. Try again.");
  } catch (error) {
    if (signal?.aborted) throw new Error("Session closed");
    if (error instanceof Error && error.message.includes("Daytona")) throw error;
    throw new Error("Could not reach Daytona. Check your connection and try again.");
  }
}

/** Build the control-plane client for a sandbox session's provider and API version. */
export async function openSandboxClient(
  sandbox: Pick<Sandbox, "provider" | "api" | "id">,
  signal?: AbortSignal,
): Promise<SandboxClient> {
  if ((sandbox.provider ?? "agent37") === "agent37") {
    return new Agent37(await sandboxKeys.read("api"));
  }
  const key = await sandboxKeys.read("daytona");
  const api = sandbox.api ?? (sandbox.id?.startsWith("sbx_") ? "v2" : await detectDaytonaApi(key, signal));
  return api === "v0" ? new DaytonaV0(key) : new DaytonaV2(key);
}
