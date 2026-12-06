package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.network.StreamState
import com.khooeee.birdsong.root.RailMode
import com.khooeee.birdsong.ui.PullableEmptyState
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map

/** The desktop rail, live: pinned then recent, filtered by title. Home always shows. Pull down to reconnect. */
@Composable
fun SessionListPane(
    model: MainViewModel,
    onPair: () -> Unit,
    filter: String,
    onFilterChange: (String) -> Unit,
    searchFocus: FocusRequester,
    onNewSession: () -> Unit,
    onFindHistory: () -> Unit,
    onShowUsage: () -> Unit,
    onShowCrons: () -> Unit,
    onShowAgentHealth: () -> Unit,
    onRename: (Session) -> Unit,
    onSnooze: (Session) -> Unit,
    mode: RailMode,
    onMode: (RailMode) -> Unit,
    modifier: Modifier = Modifier,
) {
    val list by model.list.collectAsStateWithLifecycle()
    val connection by model.connection.collectAsStateWithLifecycle()
    val selectedId by model.selectedId.collectAsStateWithLifecycle()

    Column(modifier) {
        val hasOpenSession = selectedId != null && list?.all?.any { it.id == selectedId } == true
        RailModeBar(mode, enabled = hasOpenSession, onMode = onMode)
        RailTopBar(
            onNewSession = onNewSession,
            onFindHistory = onFindHistory,
            onShowUsage = onShowUsage,
            onShowCrons = onShowCrons,
            onShowAgentHealth = onShowAgentHealth,
            onConnection = onPair,
        )
        connection.notice?.takeIf { list != null }?.let {
            Text(
                it,
                modifier = Modifier.padding(horizontal = Spacing.xl),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        HorizontalDivider()
        OutlinedTextField(
            value = filter,
            onValueChange = onFilterChange,
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = Spacing.s, end = Spacing.s, top = Spacing.m, bottom = Spacing.xs)
                .focusRequester(searchFocus),
            singleLine = true,
            shape = CircleShape,
            colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = MaterialTheme.colorScheme.outline),
            placeholder = { Text("Filter sessions") },
            leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
            trailingIcon = {
                if (filter.isNotEmpty()) {
                    IconButton(onClick = { onFilterChange("") }) {
                        Icon(Icons.Filled.Clear, contentDescription = "Clear search")
                    }
                }
            },
        )
        val refreshing by model.refreshing.collectAsStateWithLifecycle()
        PullToRefreshBox(refreshing, onRefresh = model::refresh, modifier = Modifier.weight(1f)) {
            val current = list
            val state = connection
            when {
                current == null && state is StreamState.Offline -> PullableEmptyState(
                    "Can't reach Birdsong",
                    "${state.message}\nCheck Tailscale is on and Birdsong is open.",
                )
                current == null -> PullableEmptyState(loading = true)
                current.all.isEmpty() -> PullableEmptyState("No sessions")
                else -> SessionColumn(
                    SessionNavigation.visible(current.pinned, filter),
                    SessionNavigation.visible(current.unpinned, filter),
                    selectedId,
                    model,
                    onRename,
                    onSnooze,
                )
            }
        }
    }
}

@Composable
private fun SessionColumn(
    pinned: List<Session>,
    recent: List<Session>,
    selectedId: String?,
    model: MainViewModel,
    onRename: (Session) -> Unit,
    onSnooze: (Session) -> Unit,
) {
    val listState = rememberLazyListState()
    // Only where voice is; its activity changes would otherwise recompose the whole rail.
    val voicedId by remember(model) { model.voice.status.map { it.voicedId }.distinctUntilChanged() }
        .collectAsStateWithLifecycle(null)
    val selectedIndex = SessionNavigation.selectedListIndex(pinned, recent, selectedId)
    val selectedPinned = pinned.any { it.id == selectedId }
    val historySelectionKey by model.historySelectionKey.collectAsStateWithLifecycle()
    // A reopened session can be selected before its row arrives. Key on whether the row exists
    // so it is revealed on arrival without scrolling every time its index changes.
    LaunchedEffect(selectedId, selectedPinned, selectedIndex != null, historySelectionKey) {
        if (selectedIndex != null) {
            val section = if (selectedPinned) "pinned" else "recent"
            listState.scrollIntoViewIfNeeded(selectedIndex, "$section:$selectedId")
        }
    }
    LazyColumn(Modifier.fillMaxWidth(), state = listState, contentPadding = PaddingValues(bottom = Spacing.l)) {
        if (pinned.isNotEmpty()) {
            item(key = "pinned-header", contentType = "header") { SectionHeader("Pinned") }
            items(pinned, key = { "pinned:${it.id}" }, contentType = { "session" }) {
                SessionRow(it, pinned = true, selected = it.id == selectedId, voice = it.id == voicedId, model, onRename, onSnooze)
            }
        }
        item(key = "recent-header", contentType = "header") {
            SectionHeader("Recent", top = if (pinned.isEmpty()) 16.dp else 40.dp)
        }
        items(recent, key = { "recent:${it.id}" }, contentType = { "session" }) {
            SessionRow(it, pinned = false, selected = it.id == selectedId, voice = it.id == voicedId, model, onRename, onSnooze)
        }
    }
}

/** A small-caps label, lined up with the row titles beneath it. */
@Composable
private fun SectionHeader(text: String, top: Dp = 16.dp) {
    Text(
        text.uppercase(),
        modifier = Modifier.padding(start = Spacing.xl, top = top, bottom = Spacing.s),
        style = MaterialTheme.typography.labelMedium,
        fontWeight = FontWeight.Bold,
        letterSpacing = 1.4.sp,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}
