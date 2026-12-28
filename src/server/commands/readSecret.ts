import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { text } from "node:stream/consumers";

/** A secret typed or pasted without showing it, or piped in. Never an argument: shells keep those in their history. */
export async function readSecret(question: string): Promise<string> {
  if (!process.stdin.isTTY) return (await text(process.stdin)).trim();
  process.stderr.write(question);
  const hidden = new Writable({ write: (_chunk, _encoding, done) => done() });
  const input = createInterface({ input: process.stdin, output: hidden, terminal: true });
  const answer = await new Promise<string>((resolve) => {
    input.once("line", resolve);
    // Ctrl+C and Ctrl+D.
    input.once("close", () => resolve(""));
  });
  input.close();
  process.stderr.write("\n");
  return answer.trim();
}
