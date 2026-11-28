package com.khooeee.birdsong.markdown

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp

/** A reply or step rendered from markdown, with tables as grids; links open in the browser. */
@Composable
fun MarkdownText(
    markdown: String,
    style: TextStyle,
    modifier: Modifier = Modifier,
    scale: Float = 1f,
) {
    val colors = MaterialTheme.colorScheme
    val baseFontSize = style.fontSize
    val baseLineHeight = style.lineHeight
    val baseLetterSpacing = style.letterSpacing
    val scaledStyle = if (scale == 1f) style else style.copy(
        fontSize = baseFontSize * scale,
        lineHeight = baseLineHeight * scale,
        letterSpacing = baseLetterSpacing * scale,
    )
    val blocks = remember(markdown, colors) {
        val links = TextLinkStyles(SpanStyle(textDecoration = TextDecoration.Underline))
        MarkdownRenderer(colors.onSurfaceVariant, colors.surfaceContainerHighest, links).render(markdown)
    }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        blocks.forEach { block ->
            when (block) {
                is MarkdownBlock.Prose -> Text(block.text, style = scaledStyle)
                is MarkdownBlock.Table -> MarkdownTableBlock(block.table, scaledStyle)
            }
        }
    }
}
