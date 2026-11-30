package com.khooeee.birdsong.sessions

import androidx.compose.foundation.lazy.LazyListState

/** Scroll [index] into view, minimally, like `block: "nearest"`; no-op when already fully visible. */
suspend fun LazyListState.scrollIntoViewIfNeeded(index: Int) {
    val info = layoutInfo
    val item = info.visibleItemsInfo.firstOrNull { it.index == index }
    val fullyVisible = item != null &&
        item.offset >= info.viewportStartOffset &&
        item.offset + item.size <= info.viewportEndOffset
    if (!fullyVisible) scrollToItem(index)
}
