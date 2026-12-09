package com.khooeee.birdsong.transcript

import androidx.compose.material3.ButtonDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Dp

/**
 * Stacks [header] over [links], exactly [height] tall so this pane's divider lines up with the rail's.
 * [links] centers in the space [header] leaves, shrinking from its 48dp touch target to no less than a
 * button's height; past that the stack grows instead. With no [height] (rail collapsed), both keep their own heights.
 */
@Composable
internal fun RailAlignedHeader(height: Dp, header: @Composable () -> Unit, links: @Composable () -> Unit) {
    Layout(contents = listOf(header, links)) { (headerMeasurables, linkMeasurables), constraints ->
        val loose = constraints.copy(minHeight = 0)
        val top = headerMeasurables.map { it.measure(loose) }
        val bottom = linkMeasurables.map { it.measure(loose) }
        val topHeight = top.sumOf { it.height }
        val linksHeight = bottom.maxOfOrNull { it.height } ?: 0
        val linksSpace = if (height.value > 0f) {
            maxOf(height.roundToPx() - topHeight, ButtonDefaults.MinHeight.roundToPx())
        } else {
            linksHeight
        }
        layout(constraints.maxWidth, topHeight + linksSpace) {
            var y = 0
            top.forEach { it.place(0, y); y += it.height }
            bottom.forEach { it.place(0, topHeight + (linksSpace - it.height) / 2) }
        }
    }
}
