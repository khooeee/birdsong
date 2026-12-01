package com.khooeee.birdsong.notify

import android.app.NotificationManager
import android.content.Context
import androidx.core.app.NotificationCompat

/** Alerts for finished turns, one per session (tagged with its id), so reading a session can take its alert down. */
class TurnNotifications(context: Context) {
    private val manager = context.getSystemService(NotificationManager::class.java)
    private val channel = SessionNotificationChannel(
        context = context,
        channelId = "turns",
        notificationId = ID,
        openAction = "com.khooeee.birdsong.OPEN_SESSION",
        category = NotificationCompat.CATEGORY_MESSAGE,
    )

    fun createChannel() {
        channel.create("Finished turns", "When an agent finishes a turn while Birdsong is in the background.")
    }

    fun show(sessionId: String, title: String, body: String) {
        channel.show(sessionId, sessionId, title, body)
    }

    fun cancel(sessionId: String) {
        manager.cancel(sessionId, ID)
    }

    /** Takes down alerts for sessions that are no longer unread, e.g. read on the Mac, except `keep`. */
    fun keepOnly(unreadIds: Set<String>, keep: String? = null) {
        for (active in manager.activeNotifications) {
            val tag = active.tag ?: continue
            if (active.id == ID && tag != keep && tag !in unreadIds) manager.cancel(tag, ID)
        }
    }

    private companion object {
        const val ID = 1
    }
}
