import { existsSync, realpathSync } from "node:fs";
import { join } from "node:path";
import type { AgentCliSpec } from "./AgentCliSpec";
import type { InstallSource } from "./InstallSource";

function realPath(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
}

/**
 * Tells how a CLI was installed from where its symlinks lead, so Update goes through the same
 * package manager: a self-updater would fight Homebrew or npm (Claude Code refuses to).
 */
export function detectInstallSource(cliPath: string, spec: AgentCliSpec): InstallSource {
  const real = realPath(cliPath);
  const selfUpdate = spec.selfUpdate && [cliPath, ...spec.selfUpdate];

  const brew = /^(.*)\/(Caskroom|Cellar)\/([^/]+)\//.exec(real);
  if (brew) {
    const [, prefix = "", room, name = ""] = brew;
    const cask = room === "Caskroom";
    const label = `Homebrew ${cask ? "cask" : "formula"} ${name}`;
    if (spec.preferSelfUpdate && selfUpdate) return { label, update: selfUpdate, latest: spec.latest };
    const bin = join(prefix, "bin", "brew");
    return {
      label,
      update: [bin, "upgrade", ...(cask ? ["--cask"] : []), name],
      latest: { brew: bin, cask, name },
    };
  }

  const npm = /^(.*)\/lib\/node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(real);
  if (npm) {
    const [, prefix = "", name = ""] = npm;
    const npmPath = join(prefix, "bin", "npm");
    const bin = existsSync(npmPath) ? npmPath : "npm";
    return { label: `npm ${name}`, update: [bin, "install", "-g", `${name}@latest`], latest: { npm: name, bin } };
  }

  const uvTool = /\/uv\/tools\/([^/]+)\//.exec(real)?.[1];
  if (uvTool) {
    return {
      label: `uv tool ${uvTool}`,
      update: ["uv", "tool", "upgrade", uvTool],
      latest: uvTool === "mistral-vibe" ? { pypi: uvTool } : undefined,
    };
  }

  return { label: "Standalone install", update: selfUpdate, latest: selfUpdate && spec.latest };
}
