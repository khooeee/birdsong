import { isRecord } from "../../shared/isRecord";
import { runCli } from "../shellEnv/runCli";
import type { LatestSource } from "./LatestSource";
import { parseVersion } from "./parseVersion";

const TIMEOUT_MS = 10_000;

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

function readJsonString(json: string, path: (string | number)[]): string | undefined {
  let value: unknown = JSON.parse(json);
  for (const key of path) {
    value = typeof key === "number"
      ? (Array.isArray(value) ? value[key] : undefined)
      : (isRecord(value) ? value[key] : undefined);
  }
  return typeof value === "string" ? value : undefined;
}

async function read(source: LatestSource): Promise<string | undefined> {
  if ("npm" in source) {
    if (source.bin) {
      // Use the same registry configuration as the npm install command.
      const result = await runCli(source.bin, ["view", `${source.npm}@latest`, "version", "--json", "--prefer-online"], TIMEOUT_MS);
      return result.code === 0 ? readJsonString(result.stdout, []) : undefined;
    }
    const json = await fetchText(`https://registry.npmjs.org/${encodeURIComponent(source.npm)}/latest`);
    return readJsonString(json, ["version"]);
  }
  if ("pypi" in source) {
    const json = await fetchText(`https://pypi.org/pypi/${encodeURIComponent(source.pypi)}/json`);
    return readJsonString(json, ["info", "version"]);
  }
  if ("brew" in source) {
    const result = await runCli(source.brew, ["info", "--json=v2", source.cask ? "--cask" : "--formula", source.name],
      TIMEOUT_MS, { HOMEBREW_NO_AUTO_UPDATE: "1", HOMEBREW_NO_ANALYTICS: "1" });
    if (result.code !== 0) return undefined;
    const path = source.cask ? ["casks", 0, "version"] : ["formulae", 0, "versions", "stable"];
    return readJsonString(result.stdout, path);
  }
  if ("github" in source) {
    const json = await fetchText(`https://api.github.com/repos/${source.github}/releases/latest`);
    return readJsonString(json, ["tag_name"]);
  }
  return source.pattern.exec(await fetchText(source.page))?.[1];
}

/** The latest version from the install's release source, when it can be read. */
export async function readLatestVersion(source: LatestSource | undefined): Promise<string | undefined> {
  if (!source) return undefined;
  try {
    const version = await read(source);
    // Casks append a build number: "1.5.24,5270640559783936".
    return version ? parseVersion(version) : undefined;
  } catch {
    return undefined;
  }
}
