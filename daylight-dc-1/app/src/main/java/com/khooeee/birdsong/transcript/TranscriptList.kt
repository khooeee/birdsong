package com.khooeee.birdsong.transcript

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.MessageBookmark
import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Prompts, steering messages and replies, newest at the bottom. Laid out from the bottom up, so a streaming reply
 * grows upward and the end stays in view; a new turn scrolls into view unless the user has scrolled up.
 * [scrollToBottomRequest] bumped on send scrolls to the end at once and resumes following it.
 */
@Composable
fun TranscriptList(
    client: BirdsongClient,
    turns: List<RemoteTurn>,
    sessionId: String,
    positions: TranscriptScrollPositions,
    onDetails: (turnId: String, atEnd: Boolean) -> Unit,
    scrollToBottomRequest: Int = 0,
    targetRowKey: String? = null,
    onTargetScrolled: () -> Unit = {},
    bookmarks: List<MessageBookmark>? = null,
    onSetBookmark: (turnId: String, eventId: String, saved: Boolean) -> Unit = { _, _, _ -> },
    highlightTarget: Boolean = false,
) {
    val rows = remember(turns) { transcriptRows(turns) }
    val savedIds = remember(bookmarks) { bookmarks?.mapTo(hashSetOf()) { it.turnId to it.eventId } }
    var highlight by remember { mutableStateOf<String?>(null) }
    var highlightRequest by remember { mutableStateOf(0) }
    val anchor = remember { positions[sessionId] }
    val anchorIndex = remember { rows.indexOfFirst { it.key == anchor?.key } }
    val listState = remember {
        if (anchor != null && anchorIndex >= 0) LazyListState(anchorIndex, anchor.listOffset) else LazyListState()
    }
    var followsEnd by remember { mutableStateOf(anchorIndex < 0 && targetRowKey == null) }
    var restored by remember { mutableStateOf(anchorIndex < 0) }
    val newestMessage = remember(turns) { newestMessageKey(turns) }
    var seenMessage by remember { mutableStateOf(anchor?.seenMessage) }
    LaunchedEffect(newestMessage, followsEnd) {
        if (followsEnd || seenMessage == null) seenMessage = newestMessage
    }
    val scope = rememberCoroutineScope()
    val jumpToBottom: () -> Unit = {
        followsEnd = true
        scope.launch { listState.scrollToItem(0) }
    }
    DisposableEffect(listState) {
        positions.attach(listState, jumpToBottom)
        onDispose {
            if (restored) positions.save(sessionId, listState, followsEnd, seenMessage)
            positions.detach(listState)
        }
    }
    LaunchedEffect(listState) {
        // A jump decides the place itself; restoring as well would scroll away from it.
        if (anchorIndex >= 0 && targetRowKey == null) anchor?.restore(listState, anchorIndex)
        restored = true
        snapshotFlow { listState.isScrollInProgress to (listState.firstVisibleItemIndex == 0 && listState.firstVisibleItemScrollOffset == 0) }
            .collect { (scrolling, atEnd) -> if (scrolling) followsEnd = atEnd }
    }
    LaunchedEffect(targetRowKey, rows) {
        val key = targetRowKey ?: return@LaunchedEffect
        val index = rows.indexOfFirst { it.key == key }
        if (index >= 0) {
            listState.scrollToRowTop(index)
            followsEnd = false
            if (highlightTarget) {
                highlight = key
                highlightRequest++
            }
            onTargetScrolled()
        }
    }
    LaunchedEffect(turns.lastOrNull()?.id) {
        if (followsEnd && targetRowKey == null) listState.scrollToItem(0)
    }
    LaunchedEffect(scrollToBottomRequest) {
        if (scrollToBottomRequest > 0) {
            followsEnd = true
            listState.scrollToItem(0)
        }
    }
    LaunchedEffect(highlightRequest) {
        if (highlight != null) {
            delay(1200)
            highlight = null
        }
    }
    val farFromEnd by rememberFarFromEnd(listState, rows)
    Box(Modifier.fillMaxSize()) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            state = listState,
            reverseLayout = true,
            contentPadding = PaddingValues(vertical = 12.dp),
        ) {
            items(rows, key = TranscriptRow::key, contentType = TranscriptRow::contentType) { row ->
                val eventId = row.bookmarkEventId
                val bookmark: (@Composable () -> Unit)? = if (savedIds != null && eventId != null) {
                    val saved = (row.turnId to eventId) in savedIds
                    val button: @Composable () -> Unit = {
                        BookmarkButton(saved, if (saved) "Remove Bookmark" else "Bookmark Message") {
                            onSetBookmark(row.turnId, eventId, !saved)
                        }
                    }
                    button
                } else null
                val background = if (highlight == row.key) {
                    Modifier.background(MaterialTheme.colorScheme.secondaryContainer)
                } else Modifier
                Box(Modifier.fillMaxWidth().then(background)) {
                    when (row) {
                        is TranscriptRow.Reply -> ReplyBlock(client, row.turn, onDetails, bookmark)
                        is TranscriptRow.Prompt -> PromptCard(row.turn.user, queued = row.turn.queued == true, bookmark = bookmark) {
                            onDetails(row.turn.id, false)
                        }
                        is TranscriptRow.Handoff -> HandoffDivider(row.turn.user) { onDetails(row.turn.id, true) }
                        is TranscriptRow.Steer -> PromptCard(
                            row.text,
                            // Mid-grey: the desktop's soft accent would wash out on the reflective screen.
                            modifier = Modifier.steerRail(MaterialTheme.colorScheme.outline, row.joinsAbove, row.joinsBelow),
                            bookmark = bookmark,
                        ) { onDetails(row.turnId, false) }
                    }
                }
            }
        }
        if (farFromEnd && !followsEnd) {
            JumpToBottomButton(
                hasNew = seenMessage != null && seenMessage != newestMessage,
                onClick = jumpToBottom,
                modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = Spacing.m),
            )
        }
    }
}
