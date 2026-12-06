package com.khooeee.birdsong.notify

import android.content.Context
import androidx.core.app.NotificationCompat

/** Failed cron run alerts, separate from turns and reminders and never taken down by unread-state updates. */
class CronNotifications(context: Context) {
    private val channel = SessionNotificationChannel(
        context = context,
        channelId = "crons",
        notificationId = 3,
        openAction = "com.khooeee.birdsong.OPEN_CRON",
        category = NotificationCompat.CATEGORY_ERROR,
    )

    fun createChannel() {
        channel.create("Cron failures", "When a scheduled cron can't run, such as when Home is off.")
    }

    /** The title names the cron, so it keys the notification; `sessionId`, when present, is opened on tap. */
    fun show(sessionId: String?, title: String, body: String) {
        channel.show(title, sessionId, title, body)
    }
}
