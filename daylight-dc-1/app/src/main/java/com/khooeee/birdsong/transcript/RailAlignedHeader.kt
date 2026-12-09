package com.khooeee.birdsong.transcript

import androidx.compose.material3.ButtonDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Dp

/**
 * Stacks [header] over [links], exactly [height] tall so this pane's divider lines up with the rail's.
 * [links] sits at the bottom, like the rail's connection-name row, so the two rows line up. It may overlap
 * the bottom of [header] by up to its own 48dp touch target less a button's height, which is within the
 * header's bottom padding; past that the stack grows instead. With no [height] (rail collapsed), both keep their own heights.
 */
@Composable
internal fun RailAlignedHeader(height: Dp, header: @Composable () -> Unit, links: @Composable () -> Unit) {
    Layout(contents = listOf(header, links)) { (headerMeasurables, linkMeasurables), constraints ->
        val loose = constraints.copy(minHeight = 0)
        val top = headerMeasurables.map { it.measure(loose) }
        val bottom = linkMeasurables.map { it.measure(loose) }
        val topHeight = top.sumOf { it.height }
        val linksHeight = bottom.maxOfOrNull { it.height } ?: 0
        val total = if (height.value > 0f) {
            maxOf(height.roundToPx(), topHeight + minOf(linksHeight, ButtonDefaults.MinHeight.roundToPx()))
        } else {
            topHeight + linksHeight
        }
        layout(constraints.maxWidth, total) {
            var y = 0
            top.forEach { it.place(0, y); y += it.height }
            bottom.forEach { it.place(0, total - it.height) }
        }
    }
}
