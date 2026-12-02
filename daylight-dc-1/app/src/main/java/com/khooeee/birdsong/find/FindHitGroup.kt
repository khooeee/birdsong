package com.khooeee.birdsong.find

import com.khooeee.birdsong.model.FindInSessionsHit

/** Hits grouped by session in newest-match-first order, matching desktop Find in History. */
data class FindHitGroup(
    val sessionId: String,
    val title: String,
    val hits: List<FindInSessionsHit>,
) {
    companion object {
        fun group(hits: List<FindInSessionsHit>): List<FindHitGroup> {
            val bySession = linkedMapOf<String, Pair<String, MutableList<FindInSessionsHit>>>()
            for (hit in hits) {
                val entry = bySession.getOrPut(hit.sessionId) { hit.title to mutableListOf() }
                entry.second.add(hit)
            }
            return bySession.map { (sessionId, entry) -> FindHitGroup(sessionId, entry.first, entry.second) }
        }
    }
}
