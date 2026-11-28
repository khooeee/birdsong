package com.khooeee.birdsong.markdown

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.style.TextAlign
import org.junit.Assert.assertEquals
import org.junit.Test

class MarkdownRendererTest {
    private fun blocks(markdown: String) = MarkdownRenderer(Color.Gray, Color.LightGray, TextLinkStyles()).render(markdown)

    private fun render(markdown: String) = (blocks(markdown).single() as MarkdownBlock.Prose).text

    @Test
    fun keepsSingleLineBreaksAndSeparatesParagraphs() {
        assertEquals("one\ntwo\n\nthree", render("one\ntwo\n\nthree").text)
    }

    @Test
    fun rendersListsHeadingsQuotesAndCode() {
        val text = render("# Title\n\n- a\n- b\n  more\n\n1. x\n2. y\n\n> quoted\n\n```\ncode()\n```").text
        assertEquals("Title\n\n•  a\n•  b\n    more\n\n1.  x\n2.  y\n\n│ quoted\n\ncode()", text)
    }

    @Test
    fun linksOnlyOpenableSchemes() {
        val text = render("[site](https://example.com) [app](file:///etc) see https://x.dev")
        val urls = text.getLinkAnnotations(0, text.length).map { (it.item as LinkAnnotation.Url).url }
        assertEquals(listOf("https://example.com", "https://x.dev"), urls)
        assertEquals("site app see https://x.dev", text.text)
    }

    @Test
    fun splitsTopLevelTablesIntoGrids() {
        val blocks = blocks("Intro\n\n| Name | Qty |\n|:--|--:|\n| **a** | 1 |\n| b |\n\nAfter")
        assertEquals("Intro", (blocks[0] as MarkdownBlock.Prose).text.text)
        val table = (blocks[1] as MarkdownBlock.Table).table
        assertEquals(listOf("Name", "Qty"), table.header.map { it.text })
        assertEquals(listOf(TextAlign.Start, TextAlign.End), table.alignments)
        assertEquals(listOf(listOf("a", "1"), listOf("b", "")), table.rows.map { row -> row.map { it.text } })
        assertEquals("After", (blocks[2] as MarkdownBlock.Prose).text.text)
    }

    @Test
    fun keepsTablesInListsAsText() {
        assertEquals("•  a │ b\n    1 │ 2", render("- | a | b |\n  | - | - |\n  | 1 | 2 |").text)
    }
}
