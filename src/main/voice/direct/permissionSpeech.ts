import type { AgentPermissionRequest } from "../../../shared/agentPermissionRequest";

function norm(text: string): string {
  return text.toLowerCase().replace(/[\s.,!?'"-]+/g, " ").trim();
}

/** What to say when the agent needs approval: what it wants, then the choices. */
export function permissionPrompt(request: AgentPermissionRequest): string {
  const names = request.options.map((option) => option.name).join(", or ");
  const what = request.detail ? `${request.title}: ${request.detail}` : request.title;
  return `The agent wants to ${what}. Options: ${names}. Which one?`;
}

const APPROVE = /^(?:yes|yeah|yep|ok|okay|sure|approve|allow|go ahead|do it|sounds good|correct|right)\b/i;
const REJECT = /^(?:no|nope|deny|reject|don't|do not|cancel|stop|negative)\b/i;
const ALWAYS = /\b(?:always|every time|from now on)\b/i;

/**
 * The spoken answer as an option id: an option named in the transcript wins, then approve/reject
 * keywords pick the matching kind. Null when nothing matched.
 */
export function permissionChoice(request: AgentPermissionRequest, transcript: string): string | null {
  const said = norm(transcript);
  if (!said) return null;
  const named = request.options.find((option) => {
    const name = norm(option.name);
    return name && (said === name || said.includes(name) || (name.length > 3 && name.includes(said)));
  });
  if (named) return named.optionId;
  const always = ALWAYS.test(transcript);
  const kind = REJECT.test(transcript) ? "reject" : APPROVE.test(transcript) ? "allow" : null;
  if (!kind) return null;
  const suffix = always ? "_always" : "_once";
  const option = request.options.find((entry) => entry.kind === `${kind}${suffix}`) ??
    request.options.find((entry) => entry.kind.startsWith(kind));
  return option?.optionId ?? null;
}
