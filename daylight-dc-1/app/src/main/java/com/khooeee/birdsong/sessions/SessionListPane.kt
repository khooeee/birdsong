package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.khooeee.birdsong.model.Session
import com.khooeee.birdsong.network.StreamState
import com.khooeee.birdsong.root.RailMode
import com.khooeee.birdsong.systemload.SystemLoadMeter
import com.khooeee.birdsong.ui.PullableEmptyState
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map

/** The desktop session rail, filtered by title, by tags and to unread sessions. Home always shows. Pull down to reconnect. */
@Composable
fun SessionListPane(
    model: MainViewModel,
    connectionName: String,
    onPair: () -> Unit,
    filter: SessionFilter,
    onFilterChange: (SessionFilter) -> Unit,
    searchFocus: FocusRequester,
    onNewSession: () -> Unit,
    onFindHistory: () -> Unit,
    onShowUsage: () -> Unit,
    onShowAgentHealth: () -> Unit,
    onShowSystemLoad: () -> Unit,
    onRename: (Session) -> Unit,
    onTags: (Session) -> Unit,
    onRunWorkflow: (Session) -> Unit,
    onSnooze: (Session) -> Unit,
    mode: RailMode,
    onMode: (RailMode) -> Unit,
    onCollapse: () -> Unit,
    onHeaderHeight: (Dp) -> Unit,
    modifier: Modifier = Modifier,
) {
    val list by model.list.collectAsStateWithLifecycle()
    val connection by model.connection.collectAsStateWithLifecycle()
    val selectedId by model.selectedId.collectAsStateWithLifecycle()
    val systemLoad by model.systemLoad.collectAsStateWithLifecycle()
    val groups = remember(list) { list?.all.orEmpty().snoozeGroups() }

    Column(modifier) {
        val hasOpenSession = selectedId != null && list?.all?.any { it.id == selectedId } == true
        val density = LocalDensity.current
        // Reports how far down the divider sits, so the transcript can line its own up with it.
        Column(Modifier.onSizeChanged { onHeaderHeight(with(density) { it.height.toDp() }) }) {
            RailModeBar(mode, enabled = hasOpenSession, onMode = onMode)
            RailTopBar(
                connectionName = connectionName,
                newSessionEnabled = !connection.unreachable,
                onNewSession = onNewSession,
                onFindHistory = onFindHistory,
                onShowUsage = onShowUsage,
                onShowAgentHealth = onShowAgentHealth,
                onConnection = onPair,
                onCollapse = onCollapse,
                snoozeGroups = groups,
                onWakeSnoozeGroup = model.actions::wakeSnoozeGroup,
            )
            systemLoad?.takeUnless { connection.unreachable }?.let { SystemLoadMeter(it, onShowSystemLoad) }
            connection.notice?.takeIf { list != null }?.let {
                Text(
                    it,
                    modifier = Modifier.padding(horizontal = Spacing.xl),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        HorizontalDivider()
        val tags = remember(list) { list?.all?.tagsInUse() }
        // A selected tag drops out once no session in the rail has it.
        LaunchedEffect(tags) {
            val inUse = filter.tags.filter { tags?.hasTag(it) != false }
            if (inUse != filter.tags) onFilterChange(filter.copy(tags = inUse))
        }
        SessionFilterField(filter, tags.orEmpty(), onFilterChange, searchFocus)
        val refreshing by model.refreshing.collectAsStateWithLifecycle()
        PullToRefreshBox(refreshing, onRefresh = model::refresh, modifier = Modifier.weight(1f)) {
            val current = list
            val state = connection
            when {
                current == null && state is StreamState.Offline -> PullableEmptyState(
                    "Can't reach Birdsong",
                    "${state.message}\n${model.client.config.reachHint}",
                )
                current == null -> PullableEmptyState(loading = true)
                current.all.isEmpty() -> PullableEmptyState("No sessions")
                else -> {
                    val sections = remember(current, filter, selectedId) {
                        SessionNavigation.visibleSections(current, filter, selectedId)
                    }
                    val notice = when {
                        // Home always stays; still say when nothing else matches.
                        sections.any { section -> section.sessions.any { !it.isHome } } || filter.query.isNotBlank() -> null
                        filter.tags.isNotEmpty() -> "No matching sessions"
                        filter.unreadOnly -> "No unread sessions"
                        else -> null
                    }
                    SessionColumn(sections, selectedId, model, onRename, onTags, onRunWorkflow, onSnooze, notice)
                }
            }
        }
    }
}

@Composable
private fun SessionColumn(
    sections: List<SessionNavigation.Section>,
    selectedId: String?,
    model: MainViewModel,
    onRename: (Session) -> Unit,
    onTags: (Session) -> Unit,
    onRunWorkflow: (Session) -> Unit,
    onSnooze: (Session) -> Unit,
    notice: String?,
) {
    val listState = rememberLazyListState()
    // Only where voice is; its activity changes would otherwise recompose the whole rail.
    val voicedId by remember(model) { model.voice.status.map { it.voicedId }.distinctUntilChanged() }
        .collectAsStateWithLifecycle(null)
    val selectedRow = SessionNavigation.selectedRow(sections, selectedId)
    val historySelectionKey by model.historySelectionKey.collectAsStateWithLifecycle()
    // Reveal the selected session when its row arrives or moves to another section.
    LaunchedEffect(selectedRow?.key, historySelectionKey) {
        if (selectedRow != null) {
            listState.scrollIntoViewIfNeeded(selectedRow.index, selectedRow.key)
        }
    }
    LazyColumn(Modifier.fillMaxWidth(), state = listState, contentPadding = PaddingValues(bottom = Spacing.l)) {
        sections.forEachIndexed { index, section ->
            item(key = "${section.title}-header", contentType = "header") {
                SectionHeader(section.title, top = if (index == 0) 16.dp else 40.dp)
            }
            items(section.sessions, key = { section.rowKey(it.id) }, contentType = { "session" }) {
                SessionRow(it, pinned = section.pinned, selected = it.id == selectedId, voice = it.id == voicedId, model, onRename, onTags, onRunWorkflow, onSnooze)
            }
        }
        if (notice != null) {
            item(key = "notice", contentType = "notice") {
                Text(
                    notice,
                    modifier = Modifier.padding(horizontal = Spacing.xl, vertical = Spacing.m),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

/** A small-caps label, lined up with the row titles beneath it. */
@Composable
private fun SectionHeader(text: String, top: Dp) {
    Text(
        text.uppercase(),
        modifier = Modifier.padding(start = Spacing.xl, top = top, bottom = Spacing.s),
        style = MaterialTheme.typography.labelMedium.copy(letterSpacing = 0.11.em),
        fontWeight = FontWeight.Bold,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}
