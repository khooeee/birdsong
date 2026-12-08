import { errorMessage } from "../../../shared/errorMessage";
import { formatMcpJson } from "../../../shared/formatMcpJson";
import { getAppSettings, patchAppSettings } from "../../appSettings";
import { mcpServersPath } from "../../storage/userDataPaths";
import { writeFileAtomic } from "../../storage/writeFileAtomic";
import { readMcpServersFile } from "./readMcpServersFile";

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/**
 * Servers in mcp.json used to carry `enabled`; the new session modal now turns them on and off. Move each
 * `enabled: false` into the modal's remembered choices, save them, then drop the field from the file.
 */
export async function migrateMcpEnabled(saveSettings: () => Promise<void>): Promise<void> {
  try {
    const text = await readMcpServersFile();
    if (!text.includes('"enabled"')) return;
    const root: unknown = JSON.parse(text);
    if (!isRecord(root) || !isRecord(root.mcpServers)) return;
    const entries = Object.entries(root.mcpServers).filter(([, server]) => isRecord(server) && "enabled" in server);
    if (!entries.length) return;
    const off = entries.filter(([, server]) => (server as Record<string, unknown>).enabled === false).map(([name]) => name);
    if (off.length) {
      patchAppSettings({ lastMcpServersOff: [...new Set([...getAppSettings().lastMcpServersOff, ...off])] });
      await saveSettings();
    }
    for (const [, server] of entries) delete (server as Record<string, unknown>).enabled;
    await writeFileAtomic(mcpServersPath(), `${formatMcpJson(root)}\n`, 0o600);
  } catch (error) {
    console.warn("[mcp] could not move enabled out of mcp.json:", errorMessage(error));
  }
}
