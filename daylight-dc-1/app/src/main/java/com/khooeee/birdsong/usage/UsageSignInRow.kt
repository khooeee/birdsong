package com.khooeee.birdsong.usage

import android.text.format.DateFormat
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.font.FontWeight
import com.khooeee.birdsong.model.AgentSignIn
import java.util.Date
import java.util.Locale

private const val MINUTE_MS = 60_000L
private const val HOUR_MS = 60 * MINUTE_MS
private const val DAY_MS = 24 * HOUR_MS

/**
 * "Login expires in 28 days · Jan 19" for an agent's login in Usage. Bold within a week of ending,
 * since the Daylight screen shows no color.
 */
@Composable
fun UsageSignInRow(signIn: AgentSignIn?, now: Long) {
    val (text, bold) = signInText(signIn, now) ?: return
    Text(
        text,
        style = MaterialTheme.typography.bodyMedium,
        color = if (bold) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant,
        fontWeight = if (bold) FontWeight.SemiBold else null,
    )
}

private fun signInText(signIn: AgentSignIn?, now: Long): Pair<String, Boolean>? {
    if (signIn?.state == "signedOut") return "Signed out" to true
    if (signIn?.state != "signedIn") return null
    val endsAt = signIn.endsAt?.toLong() ?: return "Signed in · Expiry unknown" to false
    val left = endsAt - now
    val skeleton = if (left < 2 * DAY_MS) "MMMdjmm" else "MMMd"
    val pattern = DateFormat.getBestDateTimePattern(Locale.getDefault(), skeleton)
    val whenText = DateFormat.format(pattern, Date(endsAt)).toString()
    if (left <= 0) return "Login expired $whenText" to true
    return "Login expires in ${timeLeft(left)} · $whenText" to (left <= 7 * DAY_MS)
}

private fun timeLeft(ms: Long): String {
    val days = ms / DAY_MS
    if (days >= 2) return "$days days"
    val hours = ms / HOUR_MS
    if (hours >= 2) return "$hours hours"
    val minutes = maxOf(1, (ms + MINUTE_MS - 1) / MINUTE_MS)
    return if (minutes == 1L) "1 minute" else "$minutes minutes"
}
