package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.model.Session
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class RemoteEventTest {
    @Test
    fun decodesSessionsLeniently() {
        val data = """{"pinned":[{"id":"a","title":"Home","agent":"claude","cwd":"/x","status":"warp","createdAt":1,
            |"home":true,"extra":1}],"unpinned":[{"id":"b","title":"T","agent":"codex","cwd":"/y","status":"running",
            |"createdAt":2,"unread":true,"modelConfig":{"model":"M"}}]}""".trimMargin()
        val list = (RemoteEvent.decode("sessions", data) as RemoteEvent.Sessions).list
        assertEquals(Session.Status.Idle, list.pinned[0].status)
        assertTrue(list.pinned[0].isHome)
        assertTrue(list.unpinned[0].isUnread && list.unpinned[0].isWorking)
        assertEquals("M", list.unpinned[0].modelConfig?.model)
    }

    @Test
    fun decodesKeybindingsAndClearedCommands() {
        val event = RemoteEvent.decode("keybindings", """{"focusPrompt":["Control+Shift+B"],"stopAgent":[]}""")
        val bindings = (event as RemoteEvent.Keybindings).chords
        assertEquals(listOf("Control+Shift+B"), bindings["focusPrompt"])
        assertEquals(emptyList<String>(), bindings["stopAgent"])
    }

    @Test
    fun decodesTurnsAndResets() {
        val turn = RemoteEvent.decode("turn", """{"turn":{"id":"t","at":5,"status":"running","user":"hi","assistant":null,"steers":["wait"]}}""") as RemoteEvent.Turn
        assertEquals(RemoteTurn.Status.Running, turn.turn.status)
        assertEquals(listOf("wait"), turn.turn.steers)
        val reset = RemoteEvent.decode("reset", """{"turns":[{"id":"t","at":5,"status":"complete","user":"hi","assistant":"yo"}]}""") as RemoteEvent.Reset
        assertEquals("yo", reset.turns.single().assistant)
        assertEquals(emptyList<String>(), reset.turns.single().steers)
        assertEquals(RemoteEvent.TurnGone, RemoteEvent.decode("turnGone", "{}"))
        assertNull(RemoteEvent.decode("somethingNew", "{}"))
    }

    @Test
    fun decodesFindInHistoryEvents() {
        val progress = RemoteEvent.decode(
            "findProgress",
            """{"scanned":12,"total":50,"matchCount":3}""",
        ) as RemoteEvent.FindProgress
        assertEquals(12, progress.scanned)
        assertEquals(50, progress.total)
        assertEquals(3, progress.matchCount)

        val chunk = RemoteEvent.decode(
            "findChunk",
            """{"added":[{"sessionId":"s1","turnId":"t1","eventId":"e1","title":"Fix bug","agent":"claude","role":"assistant","snippet":"found it","at":1234}]}""",
        ) as RemoteEvent.FindChunk
        assertEquals(1, chunk.added.size)
        assertEquals("s1", chunk.added.single().sessionId)
        assertEquals("found it", chunk.added.single().snippet)

        val done = RemoteEvent.decode("findDone", """{"stopped":true}""") as RemoteEvent.FindDone
        assertTrue(done.stopped)
    }
}
