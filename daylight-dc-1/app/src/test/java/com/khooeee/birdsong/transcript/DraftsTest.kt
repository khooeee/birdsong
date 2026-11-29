package com.khooeee.birdsong.transcript

import com.khooeee.birdsong.model.PromptSuggestion
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DraftsTest {
    private val first = PromptSuggestion("1", "run the tests")
    private val second = PromptSuggestion("2", "open a PR")

    @Test
    fun suggestionFillsAnEmptyDraftOnce() {
        val drafts = Drafts()
        assertEquals("run the tests", drafts.suggest("s", first))
        assertEquals("run the tests", drafts["s"])
        assertNull(drafts.suggest("s", first))
    }

    @Test
    fun newSuggestionReplacesAnUntouchedOne() {
        val drafts = Drafts()
        drafts.suggest("s", first)
        assertEquals("open a PR", drafts.suggest("s", second))
        assertEquals("", drafts.suggest("s", null))
        assertEquals("", drafts["s"])
    }

    @Test
    fun editedDraftKeepsItsText() {
        val drafts = Drafts()
        drafts.suggest("s", first)
        drafts["s"] = "run the tests twice"
        assertNull(drafts.suggest("s", second))
        assertNull(drafts.suggest("s", null))
        assertEquals("run the tests twice", drafts["s"])
    }

    @Test
    fun userTextIsNeverReplaced() {
        val drafts = Drafts()
        drafts["s"] = "my own prompt"
        assertNull(drafts.suggest("s", first))
        assertEquals("my own prompt", drafts["s"])
    }
}
