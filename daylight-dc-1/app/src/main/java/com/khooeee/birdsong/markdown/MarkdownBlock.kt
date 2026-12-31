package com.khooeee.birdsong.markdown

import androidx.compose.ui.text.AnnotatedString

/** A run of a rendered reply: styled prose for one text, a table for a grid, or a diagram for a picture. */
sealed interface MarkdownBlock {
    data class Prose(val text: AnnotatedString) : MarkdownBlock
    data class Table(val table: MarkdownTable) : MarkdownBlock
    /** Mermaid [source], and the styled [code] shown until its picture arrives. */
    data class Diagram(val source: String, val code: AnnotatedString) : MarkdownBlock
}
