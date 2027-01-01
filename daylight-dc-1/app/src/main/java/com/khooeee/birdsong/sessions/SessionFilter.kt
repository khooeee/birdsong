package com.khooeee.birdsong.sessions

import androidx.compose.runtime.saveable.listSaver
import com.khooeee.birdsong.model.Session

/**
 * What the rail shows: titles containing [query], sessions with every one of [tags], and under [unreadOnly] only unread
 * or running sessions, and ones with a background task running. Unread only and tags both keep the open session: opening marks it read, and a new one has no
 * tags yet. Home always shows.
 */
data class SessionFilter(
    val query: String = "",
    val unreadOnly: Boolean = false,
    val tags: List<String> = emptyList(),
) {
    fun shows(session: Session, openId: String?): Boolean {
        if (session.isHome) return true
        if (session.id != openId) {
            if (unreadOnly && !session.isUnread && !session.isWorking && !session.hasRunningBackgroundTask) return false
            if (!tags.all { session.tags.orEmpty().hasTag(it) }) return false
        }
        val needle = query.trim()
        return needle.isEmpty() || session.title.contains(needle, ignoreCase = true)
    }

    companion object {
        val Saver = listSaver<SessionFilter, Any>(
            save = { listOf(it.query, it.unreadOnly, ArrayList(it.tags)) },
            restore = {
                SessionFilter(it[0] as String, it[1] as Boolean, (it.getOrNull(2) as? List<*>).orEmpty().filterIsInstance<String>())
            },
        )
    }
}
