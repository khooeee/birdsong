package com.khooeee.birdsong.find

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.khooeee.birdsong.model.FindInSessionsHit
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.RemoteEvent
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.PaneHeader
import com.khooeee.birdsong.ui.submitOnEnter
import com.khooeee.birdsong.ui.theme.Spacing
import java.util.UUID
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.takeWhile
import kotlinx.coroutines.launch

/** Searches all past and active sessions on the Mac and opens the chosen match. */
@Composable
fun FindInHistoryDialog(
    client: BirdsongClient,
    initialQuery: String = "",
    onSelect: (FindInSessionsHit) -> Unit,
    onDismiss: () -> Unit,
) {
    var query by remember { mutableStateOf(initialQuery) }
    var searchedQuery by remember { mutableStateOf<String?>(null) }
    var searching by remember { mutableStateOf(false) }
    var scanned by remember { mutableIntStateOf(0) }
    var totalSessions by remember { mutableIntStateOf(0) }
    var hits by remember { mutableStateOf<List<FindInSessionsHit>>(emptyList()) }
    var groups by remember { mutableStateOf<List<FindHitGroup>>(emptyList()) }
    var collapsed by remember { mutableStateOf<Set<String>>(emptySet()) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var activeSearchId by remember { mutableStateOf<String?>(null) }
    var searchJob by remember { mutableStateOf<Job?>(null) }
    val focusRequester = remember { FocusRequester() }
    val scope = rememberCoroutineScope()

    fun publishHits(next: List<FindInSessionsHit>) {
        val grouped = FindHitGroup.group(next)
        hits = next
        groups = grouped
        collapsed = if (grouped.size <= 5) emptySet() else grouped.mapTo(mutableSetOf()) { it.sessionId }
    }

    fun runSearch() {
        val needle = query.trim()
        if (needle.isEmpty()) return
        searchJob?.cancel()
        val searchId = UUID.randomUUID().toString()
        activeSearchId = searchId
        searchedQuery = needle
        searching = true
        scanned = 0
        totalSessions = 0
        errorMessage = null
        hits = emptyList()
        groups = emptyList()
        collapsed = emptySet()

        val pending = mutableListOf<FindInSessionsHit>()
        searchJob = scope.launch {
            try {
                // Stop at `findDone`: the Mac closes the stream next, and reading past it fails with an EOF.
                client.findInHistory(needle, searchId)
                    .takeWhile { it !is RemoteEvent.FindDone }
                    .collect { event ->
                        when (event) {
                            is RemoteEvent.FindProgress -> {
                                scanned = event.scanned
                                totalSessions = event.total
                            }
                            is RemoteEvent.FindChunk -> pending.addAll(event.added)
                            else -> Unit
                        }
                    }
                searching = false
                publishHits(pending.toList())
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                searching = false
                errorMessage = e.message ?: "Search failed"
            }
        }
    }

    LaunchedEffect(Unit) {
        if (initialQuery.trim().isNotEmpty()) runSearch()
        else focusRequester.requestFocus()
    }

    val trimmed = query.trim()
    val queryMatches = searchedQuery != null && searchedQuery == trimmed
    val showToggleAll = !searching && groups.isNotEmpty() && hits.size < 1000
    val allCollapsed = groups.isNotEmpty() && groups.all { it.sessionId in collapsed }

    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(Modifier.fillMaxWidth(0.9f).fillMaxHeight(0.9f), shape = MaterialTheme.shapes.large) {
            Column {
                PaneHeader("Find in History", subtitle = null) {
                    IconButton(onClick = onDismiss) { Icon(Icons.Filled.Close, contentDescription = "Close") }
                }
                Row(
                    Modifier.fillMaxWidth().padding(horizontal = Spacing.l, vertical = Spacing.m),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(Spacing.s),
                ) {
                    OutlinedTextField(
                        value = query,
                        onValueChange = { query = it },
                        modifier = Modifier
                            .weight(1f)
                            .focusRequester(focusRequester)
                            .submitOnEnter(enabled = trimmed.isNotEmpty()) { runSearch() },
                        singleLine = true,
                        shape = CircleShape,
                        colors = OutlinedTextFieldDefaults.colors(unfocusedBorderColor = MaterialTheme.colorScheme.outline),
                        placeholder = { Text("Search entire session history…") },
                        leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                        trailingIcon = {
                            if (query.isNotEmpty()) {
                                IconButton(onClick = { query = "" }) {
                                    Icon(Icons.Filled.Clear, contentDescription = "Clear")
                                }
                            }
                        },
                    )
                    OutlinedButton(onClick = ::runSearch, enabled = trimmed.isNotEmpty()) {
                        Text("Search")
                    }
                }
                if (searching || showToggleAll) {
                    Row(
                        Modifier.fillMaxWidth().padding(horizontal = Spacing.l, vertical = Spacing.xs),
                        horizontalArrangement = if (searching) Arrangement.Center else Arrangement.End,
                    ) {
                        if (searching) {
                            TextButton(onClick = {
                                val id = activeSearchId ?: return@TextButton
                                scope.launch { runCatching { client.stopFindInHistory(id) } }
                            }) { Text("Show results now") }
                        } else {
                            TextButton(onClick = {
                                collapsed = if (allCollapsed) emptySet() else groups.mapTo(mutableSetOf()) { it.sessionId }
                            }) { Text(if (allCollapsed) "Expand all" else "Collapse all") }
                        }
                    }
                }
                HorizontalDivider()
                Box(Modifier.weight(1f).fillMaxWidth()) {
                    when {
                        searching -> {
                            val text = when {
                                totalSessions > 0 && scanned >= totalSessions -> "Loading results…"
                                totalSessions > 0 -> "Searching $scanned of $totalSessions sessions"
                                else -> "Searching…"
                            }
                            EmptyState(text, loading = true)
                        }
                        errorMessage != null -> EmptyState("Search failed", errorMessage)
                        !queryMatches -> EmptyState("Type a query and press Enter.")
                        groups.isEmpty() -> EmptyState("No matches")
                        else -> FindResultsList(
                            groups = groups,
                            collapsed = collapsed,
                            query = searchedQuery.orEmpty(),
                            onToggleGroup = { id ->
                                collapsed = if (id in collapsed) collapsed - id else collapsed + id
                            },
                            onSelect = onSelect,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun FindResultsList(
    groups: List<FindHitGroup>,
    collapsed: Set<String>,
    query: String,
    onToggleGroup: (String) -> Unit,
    onSelect: (FindInSessionsHit) -> Unit,
) {
    val context = LocalContext.current
    LazyColumn(Modifier.fillMaxSize()) {
        for (group in groups) {
            val isOpen = group.sessionId !in collapsed
            item(key = "group:${group.sessionId}", contentType = "group") {
                Row(
                    Modifier
                        .fillMaxWidth()
                        .clickable { onToggleGroup(group.sessionId) }
                        .padding(horizontal = Spacing.l, vertical = Spacing.m),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(Spacing.s),
                ) {
                    Icon(
                        if (isOpen) BirdsongIcons.ChevronDown else BirdsongIcons.ChevronRight,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Text(
                        group.title,
                        modifier = Modifier.weight(1f),
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                    if (!isOpen) {
                        group.hits.firstOrNull()?.let { first ->
                            Text(
                                formatTimestamp(context, first.at),
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
                HorizontalDivider()
            }
            if (isOpen) {
                itemsIndexed(
                    group.hits,
                    key = { index, hit -> "${hit.sessionId}:${hit.eventId}:$index" },
                    contentType = { _, _ -> "hit" },
                ) { _, hit ->
                    FindHitRow(hit, query) { onSelect(hit) }
                    HorizontalDivider()
                }
            }
        }
    }
}
