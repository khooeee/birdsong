import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const scripts = dirname(fileURLToPath(import.meta.url));
const source = join(scripts, "start-as-own-app.c");
const program = join(scripts, "..", "node_modules", ".cache", "birdsong", "start-as-own-app");

/** The launcher, built on first use and after it changes. */
function build() {
  if (!existsSync(program) || statSync(program).mtimeMs < statSync(source).mtimeMs) {
    mkdirSync(dirname(program), { recursive: true });
    execFileSync("cc", ["-O", "-o", program, source], { stdio: "pipe" });
  }
  return program;
}

/**
 * Forge plugin: under `npm start` on a Mac, Birdsong asks for its own permissions instead of borrowing the
 * terminal's. Without a C compiler it starts as before, and features the terminal can't allow stay off.
 */
export const startAsOwnApp = {
  __isElectronForgePlugin: true,
  name: "start-as-own-app",
  init() {},
  /** @returns {Promise<string[] | false>} */
  async startLogic() {
    if (process.platform !== "darwin") return false;
    try {
      return [build(), createRequire(import.meta.url)("electron")];
    } catch (error) {
      console.warn(`[start-as-own-app] Birdsong will use the terminal's permissions: ${error.message}`);
      return false;
    }
  },
};
