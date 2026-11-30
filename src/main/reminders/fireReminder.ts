import { app, type BrowserWindow } from "electron";
import { revealWindow } from "../lifecycle/revealWindow";
import type { PushSender } from "../push/PushSender";
import type { SessionManager } from "../sessions/SessionManager";
import type { VoiceAgent } from "../voice/VoiceAgent";
import { sessionLabel } from "../voice/sessionLabel";
import type { Reminder } from "../../shared/reminder";
import type { ReminderAlert } from "./ReminderAlert";
import { reminderToasts } from "./reminderToasts";
import { showNotification } from "./showNotification";

type Deps = {
  sessions: SessionManager;
  voice: VoiceAgent;
  push: PushSender;
  getWindow: () => BrowserWindow | null;
};

/**
 * Tell the user a reminder is due: a notification (or an in-app toast where the OS refuses one) that
 * opens its session, a marker in that session's transcript, a dock bounce, and a chime, or speech
 * while voice is on, plus a push notification to every registered phone and tablet (iOS and Android).
 */
export function fireReminder(reminder: Reminder, { sessions, voice, push, getWindow }: Deps): void {
  const session = reminder.sessionId ? sessions.getSession(reminder.sessionId) : undefined;
  const alert: ReminderAlert = {
    title: "Reminder",
    subtitle: session ? sessionLabel(session) : undefined,
    body: reminder.message,
    onClick: () => {
      // A toast click leaves another app frontmost.
      app.focus({ steal: true });
      const win = getWindow();
      if (win) revealWindow(win);
      if (reminder.sessionId) void sessions.setActiveTab(reminder.sessionId);
    },
  };
  showNotification(alert, () => reminderToasts.show(alert));
  // Push to phones and tablets too; `alert` text mirrors the desktop notification.
  void push.send(async () => ({
    kind: "reminder",
    alert: { title: "Reminder", body: reminder.message },
    sessionId: reminder.sessionId,
    reminderId: reminder.id,
  }));
  if (reminder.sessionId) void sessions.noteReminder(reminder.sessionId, reminder.message);
  app.dock?.bounce("informational");
  // Voice reading it out stands in for the chime, as it does for the turn-finished sound.
  if (!voice.announceReminder(reminder.message, session)) getWindow()?.webContents.send("reminder:chime");
}
