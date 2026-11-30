package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.RemoteTurn
import org.junit.Assert.assertEquals
import org.junit.Test

class TranscriptRowsTest {
    @Test
    fun steersSitBetweenThePromptAndTheReply() {
        val turn = RemoteTurn(id = "t", user = "go", assistant = "done", steers = listOf("wait", "also"))
        val keys = transcriptRows(listOf(turn)).map { it.key }
        assertEquals(listOf("reply:t", "steer:t:1", "steer:t:0", "prompt:t"), keys)
    }

    @Test
    fun anAgentStartedTurnHasNoPrompt() {
        val turn = RemoteTurn(id = "t", agentStarted = true, steers = listOf("steer"))
        assertEquals(listOf("reply:t", "steer:t:0"), transcriptRows(listOf(turn)).map { it.key })
    }

    @Test
    fun aBlankSteerIsOmitted() {
        val turn = RemoteTurn(id = "t", user = "go", steers = listOf(""))
        assertEquals(listOf("reply:t", "prompt:t"), transcriptRows(listOf(turn)).map { it.key })
    }
}
