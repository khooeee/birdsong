package com.khooeee.birdsong.notify

import android.app.ActivityManager
import android.os.PowerManager
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import com.khooeee.birdsong.app.BirdsongApplication

/**
 * The Mac's data messages: `turn` shows a finished turn's alert, `reminder` a reminder that came due, `cron` a cron
 * run that failed. Turns stay off screen while the live list is showing; reminders and cron failures always alert,
 * because the list does not show them. Every kind carries the sessions still unread, so turn alerts read elsewhere
 * come down.
 */
class BirdsongMessagingService : FirebaseMessagingService() {
    /** Deprecated with registration tokens; see `PushRegistration.token`. */
    @Suppress("OVERRIDE_DEPRECATION")
    override fun onNewToken(token: String) {
        (application as BirdsongApplication).push.tokenChanged(token)
    }

    override fun onMessageReceived(message: RemoteMessage) {
        val data = message.data
        val notifications = TurnNotifications(this)
        val sessionId = data["sessionId"]?.takeIf { it.isNotEmpty() }
        if (data["kind"] == "turn" && sessionId != null && !onScreen()) {
            notifications.show(sessionId, data["title"] ?: "Birdsong", data["body"] ?: "Finished")
        }
        if (data["kind"] == "reminder") {
            ReminderNotifications(this).show(
                sessionId, data["reminderId"], data["title"] ?: "Reminder", data["body"] ?: "",
            )
        }
        if (data["kind"] == "cron") {
            CronNotifications(this).show(sessionId, data["title"] ?: "Cron failed", data["body"] ?: "")
        }
        val unreadIds = data["unreadIds"] ?: return
        notifications.keepOnly(unreadIds.split(",").filter { it.isNotEmpty() }.toSet(), keep = sessionId)
    }

    /** The session list is visible, so a banner would repeat it. A locked or off screen still alerts. */
    private fun onScreen(): Boolean {
        if (!getSystemService(PowerManager::class.java).isInteractive) return false
        val info = ActivityManager.RunningAppProcessInfo()
        ActivityManager.getMyMemoryState(info)
        return info.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND
    }
}
