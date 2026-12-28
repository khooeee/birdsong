import { errorMessage } from "../../shared/errorMessage";
import { fail } from "../fail";
import type { Command } from "./Command";
import { commands } from "./commands";
import { UsageError } from "./UsageError";

/** Run what was typed after `birdsong-server`. */
export async function runCommandLine([name = "run", ...args]: string[]): Promise<void> {
  if (name === "--version" || name === "-v") return console.log(BIRDSONG_VERSION);
  if (name === "help" || name === "--help" || name === "-h") return console.log(help());
  if (!Object.hasOwn(commands, name)) fail(`there is no ${name} command.\n\n${help()}`);
  const command = commands[name]!;
  if (args.includes("--help") || args.includes("-h")) return console.log(`${usage(command)}\n\n${command.help}`);
  try {
    await command.run(args);
  } catch (error) {
    // `parseArgs` refuses an unknown option with one of these codes.
    const typed = error instanceof UsageError || String((error as NodeJS.ErrnoException).code).startsWith("ERR_PARSE_ARGS");
    fail(typed ? `${errorMessage(error)}\n\n${usage(command)}` : errorMessage(error));
  }
}

function usage(command: Command): string {
  return command.usage.split("\n").map((line) => `  birdsong-server ${line}`).join("\n");
}

function help(): string {
  const list = Object.values(commands).map((command) => `${usage(command)}\n      ${command.help}`);
  return `Birdsong without a window, for the phone apps and Birdsong on other computers to connect to.\n\n${list.join("\n")}`;
}
