package com.khooeee.birdsong.find

import com.khooeee.birdsong.model.FindInSessionsHit
import org.junit.Assert.assertEquals
import org.junit.Test

class FindHitGroupTest {
    @Test
    fun groupsBySessionInNewestMatchOrder() {
        val hits = listOf(
            hit("s2", "t2", "e2", "Second", 300),
            hit("s1", "t1", "e1", "First", 200),
            hit("s2", "t0", "e0", "Second", 100),
        )
        val groups = FindHitGroup.group(hits)
        assertEquals(listOf("s2", "s1"), groups.map { it.sessionId })
        assertEquals(listOf("e2", "e0"), groups[0].hits.map { it.eventId })
        assertEquals(listOf("e1"), groups[1].hits.map { it.eventId })
    }

    private fun hit(sessionId: String, turnId: String, eventId: String, title: String, at: Long) =
        FindInSessionsHit(sessionId, turnId, eventId, title, "claude", "user", "match", at)
}
