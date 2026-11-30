package com.khooeee.birdsong.sessions

import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionList

/** Pure session filtering and keyboard-navigation target selection shared between the rail and shortcuts. */
object SessionNavigation {
    fun visible(sessions: List<Session>, filter: String): List<Session> {
        val needle = filter.trim()
        return sessions.filter { it.isHome || needle.isEmpty() || it.title.contains(needle, ignoreCase = true) }
    }

    fun stepTarget(list: SessionList, selectedId: String?, delta: Int, filter: String): String? {
        val order = visible(list.pinned, filter) + visible(list.unpinned, filter)
        if (order.isEmpty()) return null
        val index = order.indexOfFirst { it.id == selectedId }
        if (index < 0) return if (delta > 0) order.first().id else order.last().id
        return order[(index + delta).mod(order.size)].id
    }

    /**
     * Flat `LazyColumn` index of [selectedId] in the session list, counting the pinned/recent header rows;
     * null when [selectedId] isn't shown. `pinned`/`recent` are the already-filtered lists.
     */
    fun selectedListIndex(pinned: List<Session>, recent: List<Session>, selectedId: String?): Int? {
        if (selectedId == null) return null
        val pinnedHeader = if (pinned.isNotEmpty()) 1 else 0
        pinned.indexOfFirst { it.id == selectedId }.takeIf { it >= 0 }?.let { return pinnedHeader + it }
        recent.indexOfFirst { it.id == selectedId }.takeIf { it >= 0 }?.let { return pinnedHeader + pinned.size + 1 + it }
        return null
    }

    fun homeToggleTarget(list: SessionList, selectedId: String?, lastNonHomeId: String?): String? {
        val home = list.all.firstOrNull { it.isHome } ?: return null
        if (selectedId != home.id) return home.id
        return lastNonHomeId?.takeIf { id -> list.all.any { it.id == id } }
    }
}
