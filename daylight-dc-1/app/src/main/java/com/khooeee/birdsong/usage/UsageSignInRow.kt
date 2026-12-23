package com.khooeee.birdsong.usage

import android.content.Context
import android.text.format.DateUtils
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import com.khooeee.birdsong.model.AgentSignIn

private const val MINUTE_MS = 60_000L
private const val HOUR_MS = 60 * MINUTE_MS
private const val DAY_MS = 24 * HOUR_MS

/**
 * "Login expires in 25 days · Jan 15 – 18" for an agent's login in Usage. Bold within a week of ending,
 * since the Daylight screen shows no color.
 */
@Composable
fun UsageSignInRow(signIn: AgentSignIn?, now: Long) {
    val (text, bold) = signInText(signIn, now, LocalContext.current) ?: return
    Text(
        text,
        style = MaterialTheme.typography.bodyMedium,
        color = if (bold) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurfaceVariant,
        fontWeight = if (bold) FontWeight.SemiBold else null,
    )
}

private fun signInText(signIn: AgentSignIn?, now: Long, context: Context): Pair<String, Boolean>? {
    if (signIn?.state == "signedOut") return "Signed out" to true
    if (signIn?.state != "signedIn") return null
    val endsAt = signIn.endsAt?.toLong() ?: return "Signed in · ${noEndDate(signIn.expiry)}" to false
    val endsFrom = signIn.endsFrom?.toLong() ?: endsAt
    val flags = DateUtils.FORMAT_SHOW_DATE or DateUtils.FORMAT_ABBREV_MONTH or DateUtils.FORMAT_NO_YEAR
    val endText = DateUtils.formatDateTime(context, endsAt, flags)
    if (endsAt <= now) return "Login expired $endText" to true
    // Count down to the first date the login could end, so signing in by then is always in time.
    val left = endsFrom - now
    if (left <= 0) return "Login could expire any day · By $endText" to true
    val dates = DateUtils.formatDateRange(context, endsFrom, endsAt, flags)
    return "Login expires in ${timeLeft(left)} · $dates" to (left <= 7 * DAY_MS)
}

private fun noEndDate(expiry: String?): String = when (expiry) {
    "renews" -> "Renews automatically"
    "never" -> "Doesn't expire"
    else -> "Expiry unknown"
}

private fun timeLeft(ms: Long): String {
    val days = ms / DAY_MS
    if (days >= 2) return "$days days"
    val hours = ms / HOUR_MS
    if (hours >= 2) return "$hours hours"
    val minutes = maxOf(1, (ms + MINUTE_MS - 1) / MINUTE_MS)
    return if (minutes == 1L) "1 minute" else "$minutes minutes"
}
