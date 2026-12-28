package com.khooeee.birdsong.transcript

import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.lazy.LazyListState

/**
 * Puts a row's top edge at the top of the transcript, or as near as the end allows. The transcript is laid out from
 * the bottom up, so `scrollToItem` alone would line up the row's bottom edge and show the end of a long message.
 */
internal suspend fun LazyListState.scrollToRowTop(index: Int) {
    // Bring the row into view first, so its height is measured.
    scrollToItem(index)
    val layout = layoutInfo
    val row = layout.visibleItemsInfo.firstOrNull { it.index == index } ?: return
    scrollBy((layout.afterContentPadding - layout.topOf(row)).toFloat())
}
