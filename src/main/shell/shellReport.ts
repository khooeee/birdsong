/** Keep this much of each command's output in the agent's next prompt. */
const MAX_CHARS = 10_000;

/** What the agent is told about one `!` command the user ran: where, what, how it ended and its output. */
export function shellReport(cwd: string, command: string, output: string, exitCode: number | null): string {
  const tail = output.length > MAX_CHARS ? `… earlier output dropped\n${output.slice(-MAX_CHARS)}` : output;
  const ending = exitCode === null ? `stopped="true"` : `exit_code="${exitCode}"`;
  return [`<user_shell_command cwd="${cwd}" ${ending}>`, `$ ${command}`, tail, "</user_shell_command>"]
    .filter(Boolean)
    .join("\n");
}
