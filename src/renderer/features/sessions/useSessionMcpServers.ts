import { useEffect, useState } from "react";
import type { SessionMcpServer } from "../../../shared/sessionMcpServer";

/** The MCP servers a new session can turn on or off; null until they load. */
export function useSessionMcpServers(): SessionMcpServer[] | null {
  const [servers, setServers] = useState<SessionMcpServer[] | null>(null);
  useEffect(() => {
    let live = true;
    void window.birdsong.listSessionMcpServers().then(
      (list) => { if (live) setServers(list); },
      () => undefined,
    );
    return () => { live = false; };
  }, []);
  return servers;
}
