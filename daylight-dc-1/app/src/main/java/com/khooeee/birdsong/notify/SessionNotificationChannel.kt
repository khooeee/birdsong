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

internal class SessionNotificationChannel(
    private val context: Context,
    private val channelId: String,
    private val notificationId: Int,
    private val openAction: String,
    private val category: String,
) {
    private val manager = context.getSystemService(NotificationManager::class.java)

    fun create(name: String, description: String) {
        val channel = NotificationChannel(channelId, name, NotificationManager.IMPORTANCE_HIGH)
        channel.description = description
        manager.createNotificationChannel(channel)
    }

    fun show(tag: String, sessionId: String?, title: String, body: String) {
        if (context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        // PendingIntent identity uses the action, so each notification tag needs its own action.
        val open = Intent(context, MainActivity::class.java)
            .setAction("$openAction:$tag")
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        if (sessionId != null) open.putExtra(MainActivity.EXTRA_SESSION_ID, sessionId)
        val tap = PendingIntent.getActivity(
            context, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_stat_birdsong)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(tap)
            .setAutoCancel(true)
            .setCategory(category)
            .build()
        manager.notify(tag, notificationId, notification)
    }
}
