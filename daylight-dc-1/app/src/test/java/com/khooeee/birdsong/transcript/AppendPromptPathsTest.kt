package com.khooeee.birdsong.transcript

import org.junit.Assert.assertEquals
import org.junit.Test

class AppendPromptPathsTest {
    @Test
    fun fillsAnEmptyDraft() {
        assertEquals("/tmp/a.png ", appendPromptPaths("", listOf("/tmp/a.png")))
    }

    @Test
    fun spacesAfterText() {
        assertEquals("look at /tmp/a.png /tmp/b.jpg ", appendPromptPaths("look at", listOf("/tmp/a.png", "/tmp/b.jpg")))
        assertEquals("look at /tmp/a.png ", appendPromptPaths("look at ", listOf("/tmp/a.png")))
    }

    @Test
    fun quotesPathsWithSpacesOrQuotes() {
        assertEquals("\"/My Pics/a.png\" ", appendPromptPaths("", listOf("/My Pics/a.png")))
        assertEquals("\"/x/\\\"q\\\".png\" ", appendPromptPaths("", listOf("/x/\"q\".png")))
    }
}
