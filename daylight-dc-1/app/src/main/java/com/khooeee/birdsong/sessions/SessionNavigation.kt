package com.khooeee.birdsong.sessions

import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionList

/** Pure session filtering and keyboard-navigation target selection shared between the rail and shortcuts. */
object SessionNavigation {
    data class Section(val title: String, val sessions: List<Session>, val pinned: Boolean = false) {
        fun rowKey(id: String): String = "$title:$id"
    }

    data class RowPosition(val index: Int, val key: String)

    fun visibleSections(list: SessionList, filter: String): List<Section> {
        val needle = filter.trim()
        fun visible(sessions: List<Session>) =
            sessions.filter { it.isHome || needle.isEmpty() || it.title.contains(needle, ignoreCase = true) }

        val pinned = visible(list.pinned)
        val (snoozed, recent) = visible(list.unpinned).partition { it.isSnoozed }
        return buildList {
            if (pinned.isNotEmpty()) add(Section("Pinned", pinned, pinned = true))
            if (snoozed.isNotEmpty()) add(Section("Snoozed", snoozed))
            add(Section("Recent", recent))
        }
    }

    fun stepTarget(list: SessionList, selectedId: String?, delta: Int, filter: String): String? {
        val order = visibleSections(list, filter).flatMap { it.sessions }
        if (order.isEmpty()) return null
        val index = order.indexOfFirst { it.id == selectedId }
        if (index < 0) return if (delta > 0) order.first().id else order.last().id
        return order[(index + delta).mod(order.size)].id
    }

    /** Position of the selected row in the rendered list, including section headers. */
    fun selectedRow(sections: List<Section>, selectedId: String?): RowPosition? {
        if (selectedId == null) return null
        var offset = 0
        for (section in sections) {
            val index = section.sessions.indexOfFirst { it.id == selectedId }
            if (index >= 0) return RowPosition(offset + 1 + index, section.rowKey(selectedId))
            offset += 1 + section.sessions.size
        }
        return null
    }

    fun homeToggleTarget(list: SessionList, selectedId: String?, lastNonHomeId: String?): String? {
        val home = list.all.firstOrNull { it.isHome } ?: return null
        if (selectedId != home.id) return home.id
        return lastNonHomeId?.takeIf { id -> list.all.any { it.id == id } }
    }
}
