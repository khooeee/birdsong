package com.khooeee.birdsong.markdown

import androidx.compose.ui.text.AnnotatedString

/** A run of a rendered reply: styled prose for one text, or a table for a grid. */
sealed interface MarkdownBlock {
    data class Prose(val text: AnnotatedString) : MarkdownBlock
    data class Table(val table: MarkdownTable) : MarkdownBlock
}
