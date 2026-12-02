package com.khooeee.birdsong.model

import java.time.LocalDateTime
import java.time.OffsetDateTime
import java.time.format.DateTimeFormatter
import kotlinx.serialization.Serializable

/** One reminder from the Mac's reminders.json. Pending until it fires, then kept as done. */
@Serializable
data class ReminderItem(
    val id: String,
    /** ISO 8601 with a UTC offset. */
    val dueAt: String,
    val message: String,
    val sessionId: String? = null,
    val done: Boolean? = null,
    /** ISO 8601 with a UTC offset; when it fired. */
    val triggeredAt: String? = null,
) {
    val dueMillis: Long? get() = parseMillis(dueAt)
    val triggeredMillis: Long? get() = triggeredAt?.let(::parseMillis)

    companion object {
        /** Epoch millis for a Mac ISO time, or null when it can't be read. */
        fun parseMillis(value: String): Long? = runCatching {
            OffsetDateTime.parse(value).toInstant().toEpochMilli()
        }.recoverCatching {
            LocalDateTime.parse(value).atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli()
        }.getOrNull()

        /** A picked local date-time as ISO 8601 with its offset, as the Mac writes. */
        fun isoString(date: String, time: String): String {
            val local = LocalDateTime.parse("${date}T${time}")
            return local.atZone(java.time.ZoneId.systemDefault()).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME)
        }
    }
}

/** GET /reminders: pending soonest first, triggered newest first, plus any file errors. */
@Serializable
data class RemindersSnapshot(
    val reminders: List<ReminderItem> = emptyList(),
    val done: List<ReminderItem> = emptyList(),
    val errors: List<String> = emptyList(),
)
