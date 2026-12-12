// pi-acp 0.0.36 only handles its own built-ins through session/prompt. During
// steering it sends them straight to Pi, which can treat them as model input.
const commands = new Set([
  "/autocompact", "/changelog", "/compact", "/export", "/follow-up", "/name", "/session", "/steering",
]);

export function isPiAdapterCommand(text: string): boolean {
  return commands.has(text.trim().split(" ", 1)[0]);
}
