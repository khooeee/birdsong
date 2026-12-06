package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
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
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.network.BirdsongClient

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
    buildablePlanId: String?,
    onBuild: (eventId: String) -> Unit,
    scrollToBottomRequest: Int = 0,
    targetRowKey: String? = null,
    onTargetScrolled: () -> Unit = {},
) {
    val rows = remember(turns) { transcriptRows(turns) }
    val anchor = remember { positions[sessionId] }
    val anchorIndex = remember { rows.indexOfFirst { it.key == anchor?.key } }
    val listState = remember {
        if (anchor != null && anchorIndex >= 0) LazyListState(anchorIndex, anchor.listOffset) else LazyListState()
    }
    var followsEnd by remember { mutableStateOf(anchorIndex < 0 && targetRowKey == null) }
    var restored by remember { mutableStateOf(anchorIndex < 0) }
    DisposableEffect(listState) {
        positions.attach(listState)
        onDispose {
            if (restored) positions.save(sessionId, listState, followsEnd)
            positions.detach(listState)
        }
    }
    LaunchedEffect(listState) {
        if (anchorIndex >= 0) anchor?.restore(listState, anchorIndex)
        restored = true
        snapshotFlow { listState.isScrollInProgress to (listState.firstVisibleItemIndex == 0 && listState.firstVisibleItemScrollOffset == 0) }
            .collect { (scrolling, atEnd) -> if (scrolling) followsEnd = atEnd }
    }
    LaunchedEffect(targetRowKey, rows) {
        val key = targetRowKey ?: return@LaunchedEffect
        val index = rows.indexOfFirst { it.key == key }
        if (index >= 0) {
            followsEnd = false
            listState.scrollToItem(index)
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
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        state = listState,
        reverseLayout = true,
        contentPadding = PaddingValues(vertical = 12.dp),
    ) {
        items(rows, key = TranscriptRow::key, contentType = TranscriptRow::contentType) { row ->
            when (row) {
                is TranscriptRow.Reply -> ReplyBlock(client, row.turn, buildablePlanId, onBuild, onDetails)
                is TranscriptRow.Prompt -> PromptCard(row.turn.user, queued = row.turn.queued == true) {
                    onDetails(row.turn.id, false)
                }
                is TranscriptRow.Handoff -> HandoffDivider(row.turn.user) { onDetails(row.turn.id, true) }
                is TranscriptRow.Steer -> PromptCard(
                    row.text,
                    // Mid-grey: the desktop's soft accent would wash out on the reflective screen.
                    modifier = Modifier.steerRail(MaterialTheme.colorScheme.outline, row.joinsAbove, row.joinsBelow),
                ) { onDetails(row.turnId, false) }
            }
        }
    }
}
