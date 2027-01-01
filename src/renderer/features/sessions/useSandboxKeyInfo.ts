import { useEffect, useState } from "react";

/** Which sandbox keys are saved, loaded when New Session switches to a sandbox. */
export function useSandboxKeyInfo(sandbox: boolean) {
  const [info, setInfo] = useState<Awaited<ReturnType<typeof window.birdsong.getSandboxKeyInfo>>>();
  useEffect(() => {
    if (sandbox) void window.birdsong.getSandboxKeyInfo().then(setInfo).catch(() => undefined);
  }, [sandbox]);
  return { info, missing: !!info && (!info.api || !info.claude) };
}
