package com.khooeee.birdsong.sessions

import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.model.SessionList

/** Pure session filtering and keyboard-navigation target selection shared between the rail and shortcuts. */
object SessionNavigation {
    data class Section(val title: String, val sessions: List<Session>, val pinned: Boolean = false) {
        fun rowKey(id: String): String = "$title:$id"
    }

    data class RowPosition(val index: Int, val key: String)

    fun visibleSections(list: SessionList, filter: SessionFilter, openId: String?): List<Section> {
        fun visible(sessions: List<Session>) = sessions.filter { filter.shows(it, openId) }

        val pinned = visible(list.pinned)
        val (snoozed, recent) = visible(list.unpinned).partition { it.isSnoozed }
        return buildList {
            if (pinned.isNotEmpty()) add(Section("Pinned", pinned, pinned = true))
            if (snoozed.isNotEmpty()) add(Section("Snoozed", snoozed))
            add(Section("Recent", recent))
        }
    }

    fun stepTarget(list: SessionList, selectedId: String?, delta: Int, filter: SessionFilter): String? {
        val order = visibleSections(list, filter, selectedId).flatMap { it.sessions }
        if (order.isEmpty()) return null
        val index = order.indexOfFirst { it.id == selectedId }
        if (index < 0) return if (delta > 0) order.first().id else order.last().id
        return order[(index + delta).mod(order.size)].id
    }

    /** The visible session after [id], else the one before; null when it's hidden or alone. */
    fun neighbor(list: SessionList, id: String, filter: SessionFilter): String? {
        val order = visibleSections(list, filter, id).flatMap { it.sessions }
        val index = order.indexOfFirst { it.id == id }
        if (index < 0) return null
        return (order.getOrNull(index + 1) ?: order.getOrNull(index - 1))?.id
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
