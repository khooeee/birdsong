/** End the command with a message for the user, and exit code 1. */
export function fail(message: string): never {
  console.error(`birdsong-server: ${message}`);
  process.exit(1);
}
