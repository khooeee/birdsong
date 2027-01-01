/** Apply the same prompt and workflow rules to crons.json and POST /crons. */
export function parseCronAction({ prompt, workflow, target }: Record<string, unknown>) {
  if (prompt !== undefined && typeof prompt !== "string") throw new Error("prompt must be a string");
  if (workflow === undefined) {
    if (!prompt?.trim()) throw new Error("prompt is required");
    return { prompt };
  }
  if (target === "home") throw new Error("Home crons cannot start workflows");
  if (typeof workflow !== "string" || !workflow.trim()) throw new Error("workflow must be a saved workflow name");
  return { workflow: workflow.trim(), prompt: prompt?.trim() ? prompt : undefined };
}
