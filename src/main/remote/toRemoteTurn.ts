import { isNoticeTurn } from "../../shared/isNoticeTurn";
import { isHandoffTurn } from "../../shared/isHandoffTurn";
import { isShellTurn } from "../../shared/isShellTurn";
import { isVoiceTurn } from "../../shared/isVoiceTurn";
import { turnImages } from "../../shared/turnImages";
import type { TranscriptTurn } from "../../shared/transcript";
import { noticeMarkdown } from "./noticeMarkdown";
import type { RemoteTurn } from "./RemoteTurn";
import { shellReplyMarkdown } from "./shellReplyMarkdown";

/** Drop thoughts, tool calls and file diffs so streaming a turn to a phone stays small. */
export function toRemoteTurn(turn: TranscriptTurn): RemoteTurn {
  // A divider on phones; older apps show it as a prompt with no reply.
  if (isHandoffTurn(turn)) {
    return { id: turn.id, at: turn.at, status: turn.status, user: turn.user.text, assistant: null, nonAgent: true, handoff: true };
  }
  // Phones show a `!` command as a prompt and its output as a fenced reply.
  if (isShellTurn(turn)) {
    return {
      id: turn.id, at: turn.at, status: turn.status, user: `$ ${turn.user.text}`,
      assistant: shellReplyMarkdown(turn) || null, nonAgent: true,
    };
  }
  // Phones have no voice rows: mark what was heard and said so they don't read as a prompt and the agent's reply.
  if (isVoiceTurn(turn)) {
    return {
      id: turn.id, at: turn.at, status: turn.status, user: turn.user ? `🎙 ${turn.user.text}` : "",
      agentStarted: turn.user ? undefined : true, assistant: turn.assistant ? `🔊 ${turn.assistant.text}` : null, nonAgent: true,
    };
  }
  // A Birdsong notice, such as a snooze ending, shows as a reply on its own.
  if (isNoticeTurn(turn)) {
    return {
      id: turn.id, at: turn.at, status: turn.status, user: "", agentStarted: true,
      assistant: turn.assistant && noticeMarkdown(turn.assistant), nonAgent: true,
    };
  }
  const reply = turn.assistant;
  const steers = turn.events.filter((event) => event.role === "user" && event.text);
  return {
    id: turn.id,
    at: turn.at,
    status: turn.status,
    user: turn.user?.text ?? "Claude started a turn",
    userEventId: turn.user?.id,
    agentStarted: turn.user ? undefined : true,
    queued: turn.user?.queued || undefined,
    // In the reply's place, phones say why a message never reached the agent, unless it may still.
    assistant: reply?.text ?? (turn.user?.queued ? null : turn.user?.unsent) ?? null,
    assistantEventId: reply?.id,
    steers: steers.length ? steers.map((event) => event.text) : undefined,
    steerEventIds: steers.length ? steers.map((event) => event.id) : undefined,
    activity: turn.status === "running" ? "Thinking" : undefined,
    imageNames: imageNamesOrUndefined(turn),
  };
}

function imageNamesOrUndefined(turn: TranscriptTurn): string[] | undefined {
  const images = turnImages(turn.events);
  return images.length ? images : undefined;
}
