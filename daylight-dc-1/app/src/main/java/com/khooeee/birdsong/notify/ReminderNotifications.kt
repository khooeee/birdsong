package com.khooeee.birdsong.notify

import android.content.Context
import androidx.core.app.NotificationCompat

/** Reminder alerts, separate from finished-turn alerts and never taken down by unread-state updates. */
class ReminderNotifications(context: Context) {
    private val channel = SessionNotificationChannel(
        context = context,
        channelId = "reminders",
        notificationId = 2,
        openAction = "com.khooeee.birdsong.OPEN_REMINDER",
        category = NotificationCompat.CATEGORY_REMINDER,
    )

    fun createChannel() {
        channel.create("Reminders", "When a reminder you set comes due.")
    }

    /** `reminderId` keys the notification; `sessionId`, when present, is opened on tap. */
    fun show(sessionId: String?, reminderId: String?, title: String, body: String) {
        channel.show(reminderId ?: "reminder", sessionId, title, body)
    }
}
