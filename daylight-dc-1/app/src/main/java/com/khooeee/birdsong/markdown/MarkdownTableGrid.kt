package com.khooeee.birdsong.markdown

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/**
 * A table's header and its first [rowLimit] rows (all when null) as a grid: a bold header on a gray band and
 * rules between cells. Each column is as wide as its widest cell, up to a cap past which cells wrap.
 */
@Composable
fun MarkdownTableGrid(table: MarkdownTable, style: TextStyle, modifier: Modifier = Modifier, rowLimit: Int? = null) {
    val colors = MaterialTheme.colorScheme
    val rows = listOf(table.header) + table.rows.take(rowLimit ?: table.rows.size)
    val columns = table.header.size
    val policy = remember(rows.size, columns) { MarkdownTableGridPolicy(rows.size, columns, maxColumn = 280.dp) }
    Layout(
        modifier = modifier,
        measurePolicy = policy,
        content = {
            Box(Modifier.background(colors.surfaceContainerHighest))
            rows.forEachIndexed { index, row ->
                val rowStyle = if (index == 0) style.copy(fontWeight = FontWeight.SemiBold) else style
                row.forEachIndexed { column, cell ->
                    Text(cell, Modifier.padding(horizontal = 12.dp, vertical = 6.dp), style = rowStyle.copy(textAlign = table.alignments[column]))
                }
            }
            repeat(rows.size - 1 + columns - 1) { Box(Modifier.background(colors.outline)) }
        },
    )
}
