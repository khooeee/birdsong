package com.khooeee.birdsong.sessions

import androidx.compose.foundation.lazy.LazyListState

/** Reveal the row if needed, even if the last layout still has a different row at [index]. */
suspend fun LazyListState.scrollIntoViewIfNeeded(index: Int, key: String) {
    val info = layoutInfo
    val item = info.visibleItemsInfo.firstOrNull { it.index == index && it.key == key }
    val fullyVisible = item != null &&
        item.offset >= info.viewportStartOffset &&
        item.offset + item.size <= info.viewportEndOffset
    if (!fullyVisible) scrollToItem(index)
}
