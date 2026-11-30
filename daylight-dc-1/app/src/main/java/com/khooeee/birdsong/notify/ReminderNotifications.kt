package com.khooeee.birdsong.notify

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import androidx.core.app.NotificationCompat
import com.khooeee.birdsong.MainActivity
import com.khooeee.birdsong.R

/** Reminder alerts, separate from finished-turn alerts and never taken down by unread-state updates. */
class ReminderNotifications(private val context: Context) {
    private val manager = context.getSystemService(NotificationManager::class.java)

    fun createChannel() {
        val channel = NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_HIGH)
        channel.description = "When a reminder you set comes due."
        manager.createNotificationChannel(channel)
    }

    /** `reminderId` keys the notification; `sessionId`, when present, is opened on tap. */
    fun show(sessionId: String?, reminderId: String?, title: String, body: String) {
        if (context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val tag = reminderId ?: FALLBACK_TAG
        val open = Intent(context, MainActivity::class.java)
            .setAction("$OPEN_ACTION:$tag")
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        if (sessionId != null) open.putExtra(MainActivity.EXTRA_SESSION_ID, sessionId)
        val tap = PendingIntent.getActivity(
            context, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val notification = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_birdsong)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(tap)
            .setAutoCancel(true)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .build()
        manager.notify(tag, ID, notification)
    }

    private companion object {
        const val CHANNEL = "reminders"
        const val OPEN_ACTION = "com.khooeee.birdsong.OPEN_REMINDER"
        const val FALLBACK_TAG = "reminder"
        const val ID = 2
    }
}
