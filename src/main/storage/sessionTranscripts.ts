import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";
import { encodeJsonl } from "./encodeJsonl";
import { readJsonlFile } from "./readJsonlFile";
import { sessionTranscriptPath } from "./userDataPaths";
import { writeFileAtomic } from "./writeFileAtomic";

function stripQueued(item: TranscriptItem): TranscriptItem {
  const { queued: _queued, ...rest } = item;
  return rest;
}

function stripTurnQueued(turn: TranscriptTurn): TranscriptTurn {
  return {
    ...turn,
    user: turn.user ? stripQueued(turn.user) : null,
    assistant: turn.assistant ? stripQueued(turn.assistant) : null,
    events: turn.events.map(stripQueued),
  };
}

/** A due-reminder marker saved before Birdsong dropped reminders; nothing shows these any more. */
function isRetiredReminderTurn(turn: TranscriptTurn): boolean {
  return (turn.user?.role as string | undefined) === "reminder";
}

export async function loadTranscript(sessionId: string): Promise<TranscriptTurn[]> {
  const turns = await readJsonlFile<TranscriptTurn>(sessionTranscriptPath(sessionId));
  return turns.filter((turn) => !isRetiredReminderTurn(turn)).map(stripTurnQueued);
}

export async function saveTranscript(sessionId: string, turns: TranscriptTurn[]): Promise<void> {
  await writeFileAtomic(sessionTranscriptPath(sessionId), encodeJsonl(turns.map(stripTurnQueued)));
}
