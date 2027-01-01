import { useEffect, useState } from "react";
import type { SandboxProvider } from "../../../shared/sandboxProvider";

/** Which sandbox keys are saved, loaded when New Session switches to a sandbox provider. */
export function useSandboxKeyInfo(provider: SandboxProvider | null) {
  const [info, setInfo] = useState<Awaited<ReturnType<typeof window.birdsong.getSandboxKeyInfo>>>();
  useEffect(() => {
    if (provider) void window.birdsong.getSandboxKeyInfo().then(setInfo).catch(() => undefined);
  }, [provider]);
  const hasProviderKey = provider === "daytona" ? !!info?.daytona : !!info?.api;
  return { info, missing: !!provider && !!info && (!hasProviderKey || !info.claude) };
}
