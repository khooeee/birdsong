package com.khooeee.birdsong.transcript

import androidx.compose.foundation.lazy.LazyListLayoutInfo
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow

/** Whether the transcript is scrolled more than one screen above its end. */
@Composable
internal fun rememberFarFromEnd(list: LazyListState, rows: List<TranscriptRow>): State<Boolean> {
    val far = remember(list) { mutableStateOf(false) }
    val currentRows by rememberUpdatedState(rows)
    LaunchedEffect(list) {
        val heights = RowHeights()
        snapshotFlow { list.layoutInfo to currentRows }.collect { (layout, rows) ->
            heights.record(layout, rows)
            far.value = heights.isFarFromEnd(layout, rows)
        }
    }
    return far
}

/**
 * LazyColumn only knows the heights of rows on screen, so this remembers the ones already scrolled past. A row not
 * measured since its text last changed counts as a full screen.
 */
private class RowHeights {
    private val heights = HashMap<String, Pair<TranscriptRow, Int>>()

    fun record(layout: LazyListLayoutInfo, rows: List<TranscriptRow>) {
        for (item in layout.visibleItemsInfo) {
            val row = rows.getOrNull(item.index)?.takeIf { it.key == item.key } ?: continue
            heights[row.key] = row to item.size
        }
    }

    fun isFarFromEnd(layout: LazyListLayoutInfo, rows: List<TranscriptRow>): Boolean {
        // Rows run from the bottom up, so the first visible one is the lowest and those before it are below the screen.
        val lowest = layout.visibleItemsInfo.firstOrNull() ?: return false
        val screen = layout.viewportSize.height
        var below = -lowest.offset
        for (index in lowest.index - 1 downTo 0) {
            if (below > screen) return true
            val row = rows.getOrNull(index) ?: continue
            below += heights[row.key]?.takeIf { (measured, _) -> measured == row }?.second ?: screen
        }
        return below > screen
    }
}
