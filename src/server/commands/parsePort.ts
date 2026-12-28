import { UsageError } from "./UsageError";

export function parsePort(text: string): number {
  const port = Number(text);
  if (!/^\d+$/.test(text) || port < 1 || port > 65535) throw new UsageError(`${text} isn't a port. Use a number from 1 to 65535.`);
  return port;
}
