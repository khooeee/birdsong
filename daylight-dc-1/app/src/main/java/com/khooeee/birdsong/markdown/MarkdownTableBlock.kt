package com.khooeee.birdsong.markdown

import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp

/** Body rows shown inline before "More...", as on the desktop and iPhone. */
private const val PreviewRows = 7

/**
 * A table in a reply, scrolling sideways when wide. Past seven rows it shows the first seven and a centered
 * "More..." row, as wide as the visible table, that opens the whole table in a dialog.
 */
@Composable
fun MarkdownTableBlock(table: MarkdownTable, style: TextStyle) {
    var open by rememberSaveable { mutableStateOf(false) }
    val clipped = table.rows.size > PreviewRows
    val shape = MaterialTheme.shapes.small
    val outline = MaterialTheme.colorScheme.outline
    val scroll = rememberScrollState()
    Layout(
        modifier = Modifier.clip(shape).border(1.dp, outline, shape),
        content = {
            // A table that fits leaves sideways swipes to the session list.
            MarkdownTableGrid(table, style, Modifier.horizontalScroll(scroll, enabled = scroll.maxValue > 0), rowLimit = PreviewRows)
            if (clipped) {
                HorizontalDivider(color = outline)
                TextButton(onClick = { open = true }, shape = shape) { Text("More...", style = style) }
            }
        },
    ) { measurables, constraints ->
        val grid = measurables.first().measure(constraints.copy(minHeight = 0, maxHeight = Constraints.Infinity))
        val below = measurables.drop(1).map { it.measure(Constraints.fixedWidth(grid.width)) }
        layout(grid.width, grid.height + below.sumOf { it.height }) {
            var y = 0
            (listOf(grid) + below).forEach {
                it.place(0, y)
                y += it.height
            }
        }
    }
    if (open) MarkdownTableDialog(table, style) { open = false }
}
