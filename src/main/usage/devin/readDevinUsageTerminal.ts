import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { cliEnv } from "../../shellEnv/cliEnv";
import type { UsageReading } from "../UsageReading";
import { parseDevinUsage } from "./parseDevinUsage";

const DEVIN_IDLE = "\x1b]7501;state=idle:app=devin\x1b\\";
const DEVIN_PROMPT = "Ask Devin to build features, fix bugs, or work on your code";
const REPORT_END = /No usage yet in this session\.|Not logged in\.|Timed out fetching account usage\.|Unknown command: \/usage/i;
const TIMEOUT_MS = 20_000;
const OUTPUT_LIMIT = 64_000;

function terminalCommand(): { executable: string; args: string[] } | undefined {
  if (process.platform === "darwin") {
    // macOS script requires a terminal on stdin. Expect can relay from a pipe.
    return {
      executable: "/usr/bin/expect",
      args: ["-c", "spawn -noecho $env(BIRDSONG_DEVIN_USAGE_CLI) --process-model in-process --respect-workspace-trust=false; stty rows 40 columns 120 < $spawn_out(slave,name); interact"],
    };
  }
  if (process.platform === "linux") {
    return {
      executable: "/usr/bin/script",
      args: ["--quiet", "--return", "--command", 'stty rows 40 cols 120; exec "$BIRDSONG_DEVIN_USAGE_CLI" --process-model in-process --respect-workspace-trust=false', "/dev/null"],
    };
  }
}

/** Drive only Devin's built-in /usage command after the fresh terminal session is ready. */
export async function readDevinUsageTerminal(command: string): Promise<UsageReading> {
  const terminal = terminalCommand();
  if (!terminal) return { meters: [] };
  const env = await cliEnv();
  // This is our own empty directory, so the CLI can skip the interactive trust prompt.
  const cwd = await mkdtemp("/tmp/birdsong-devin-");
  try {
    return await readSession(terminal, command, cwd, env);
  } finally {
    await rm(cwd, { recursive: true, force: true }).catch(() => {});
  }
}

function readSession(
  terminal: { executable: string; args: string[] },
  command: string,
  cwd: string,
  env: NodeJS.ProcessEnv,
): Promise<UsageReading> {
  return new Promise((resolve) => {
    const child = spawn(terminal.executable, terminal.args, {
      cwd,
      env: { ...env, TERM: "xterm-256color", BIRDSONG_DEVIN_USAGE_CLI: command },
      stdio: ["pipe", "pipe", "ignore"],
    });
    let stage: "starting" | "typing" | "reading" = "starting";
    let output = "";
    let report: UsageReading = { meters: [] };
    let done = false;
    let settle: NodeJS.Timeout | undefined;
    let stop: NodeJS.Timeout | undefined;

    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(deadline);
      clearTimeout(settle);
      if (child.pid && child.exitCode === null && child.signalCode === null) {
        if (stage === "reading") child.stdin.write("\x04");
        else child.stdin.end();
        stop = setTimeout(() => child.kill("SIGKILL"), 1_000);
        stop.unref();
      }
    };

    const deadline = setTimeout(finish, TIMEOUT_MS);
    child.once("error", finish);
    child.once("close", () => {
      finish();
      clearTimeout(stop);
      resolve(report);
    });
    child.stdin.on("error", finish);
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      if (done) return;
      output = (output + chunk).slice(-OUTPUT_LIMIT);
      if (stage === "starting") {
        if (!output.includes(DEVIN_PROMPT) || !output.includes(DEVIN_IDLE)) return;
        stage = "typing";
        output = "";
        child.stdin.write("/usage");
      } else if (stage === "typing") {
        // Wait for Devin to render the command before pressing Enter. A single write can be treated as a paste.
        if (!output.includes("/usage")) return;
        stage = "reading";
        output = "";
        child.stdin.write("\r");
      } else {
        report = parseDevinUsage(output);
        if (REPORT_END.test(output)) return finish();
        if (!report.meters.length) return;
        clearTimeout(settle);
        settle = setTimeout(finish, 300);
      }
    });
  });
}
