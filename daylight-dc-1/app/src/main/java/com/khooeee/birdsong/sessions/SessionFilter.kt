package com.khooeee.birdsong.sessions

import androidx.compose.runtime.saveable.listSaver
import com.khooeee.birdsong.model.Session

/**
 * What the rail shows: titles containing [query], and under [unreadOnly] only unread or running sessions plus the open one,
 * which opening marks read. Home always shows.
 */
data class SessionFilter(val query: String = "", val unreadOnly: Boolean = false) {
    fun shows(session: Session, openId: String?): Boolean {
        if (session.isHome) return true
        if (unreadOnly && !session.isUnread && !session.isWorking && session.id != openId) return false
        val needle = query.trim()
        return needle.isEmpty() || session.title.contains(needle, ignoreCase = true)
    }

    companion object {
        val Saver = listSaver<SessionFilter, Any>(
            save = { listOf(it.query, it.unreadOnly) },
            restore = { SessionFilter(it[0] as String, it[1] as Boolean) },
        )
    }
}
