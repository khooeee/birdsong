package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.Session
import org.junit.Assert.assertEquals
import org.junit.Test

class SessionSubtitleTest {
    private fun subtitle(cwd: String, agent: String = "codex") =
        sessionSubtitle(Session(id = "s", title = "T", agent = agent, cwd = cwd))

    @Test
    fun putsTheFolderNameBeforeTheAgent() {
        assertEquals("beaver · Codex", subtitle("/Users/me/beaver"))
        assertEquals("beaver · Codex", subtitle("/Users/me/beaver/"))
    }

    @Test
    fun fallsBackToTheAgentWithoutAFolderName() {
        assertEquals("Codex", subtitle(""))
        assertEquals("Codex", subtitle("/"))
    }

    @Test
    fun keepsAnUnknownAgentsRawName() {
        assertEquals("beaver · newagent", subtitle("/x/beaver", agent = "newagent"))
    }
}
