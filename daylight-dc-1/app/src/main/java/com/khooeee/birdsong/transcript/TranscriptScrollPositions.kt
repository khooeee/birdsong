package com.khooeee.birdsong.transcript

import androidx.compose.foundation.gestures.animateScrollBy
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.runtime.snapshotFlow
import kotlinx.coroutines.flow.first
import kotlin.math.roundToInt

/** Reading positions survive the transcript leaving composition during session and mode switches. */
class TranscriptScrollPositions {
    data class Anchor(
        val key: String,
        /** The newest message when the reader was last at the end. */
        val seenMessage: String?,
        val offset: Int,
        private val height: Int,
        private val width: Int,
    ) {
        suspend fun restore(list: LazyListState, index: Int) {
            snapshotFlow { list.layoutInfo.totalItemsCount }.first { it > 0 }
            if (list.layoutInfo.visibleItemsInfo.none { it.key == key }) list.scrollToItem(index)
            val layout = list.layoutInfo
            val row = layout.visibleItemsInfo.firstOrNull { it.key == key } ?: return
            val depth = if (width == layout.viewportSize.width || height == 0) {
                offset
            } else {
                (offset.toFloat() / height * row.size).roundToInt()
            }.coerceAtMost((row.size - 1).coerceAtLeast(0))
            if (depth != -row.offset) list.scrollToItem(index, depth)
        }
    }

    private val anchors = mutableMapOf<String, Anchor>()
    private var visibleList: LazyListState? = null
    private var jumpVisibleToBottom: (() -> Unit)? = null

    operator fun get(sessionId: String): Anchor? = anchors[sessionId]

    fun clear(sessionId: String) {
        anchors.remove(sessionId)
    }

    fun attach(list: LazyListState, jumpToBottom: () -> Unit) {
        visibleList = list
        jumpVisibleToBottom = jumpToBottom
    }

    fun detach(list: LazyListState) {
        if (visibleList !== list) return
        visibleList = null
        jumpVisibleToBottom = null
    }

    fun save(sessionId: String, list: LazyListState, followsEnd: Boolean, seenMessage: String?) {
        if (followsEnd) {
            anchors.remove(sessionId)
            return
        }
        val layout = list.layoutInfo
        val row = layout.visibleItemsInfo.firstOrNull { it.index == list.firstVisibleItemIndex } ?: return
        val key = row.key as? String ?: return
        anchors[sessionId] = Anchor(key, seenMessage, list.firstVisibleItemScrollOffset, row.size, layout.viewportSize.width)
    }

    fun jumpToBottom() {
        jumpVisibleToBottom?.invoke()
    }

    suspend fun page(towardOlder: Boolean) {
        val list = visibleList ?: return
        val direction = if (towardOlder) -1f else 1f
        val distance = list.layoutInfo.viewportSize.height * direction
        if (distance != 0f) list.animateScrollBy(distance)
    }
}
