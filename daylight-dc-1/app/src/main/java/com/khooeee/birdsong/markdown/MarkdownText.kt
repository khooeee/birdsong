package com.khooeee.birdsong.markdown

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.BirdsongClient

/** A reply or step rendered from markdown, with tables as grids and Mermaid diagrams as pictures; links open in the browser. */
@Composable
fun MarkdownText(
    client: BirdsongClient,
    markdown: String,
    style: TextStyle,
    modifier: Modifier = Modifier,
) {
    val colors = MaterialTheme.colorScheme
    val blocks = remember(markdown, colors) {
        MarkdownRenderer(colors.onSurfaceVariant, colors.surfaceContainerHighest, UnderlinedLinks).render(markdown)
    }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        blocks.forEach { block ->
            when (block) {
                is MarkdownBlock.Prose -> MarkdownProse(block.text, style)
                is MarkdownBlock.Table -> MarkdownTableBlock(block.table, style)
                is MarkdownBlock.Diagram -> MarkdownDiagram(client, block, style)
            }
        }
    }
}
