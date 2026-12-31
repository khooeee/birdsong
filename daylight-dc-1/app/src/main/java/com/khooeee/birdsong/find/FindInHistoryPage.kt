package com.khooeee.birdsong.find

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import com.khooeee.birdsong.model.FindInSessionsHit
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.RemoteEvent
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.FullScreenPage
import com.khooeee.birdsong.ui.submitOnEnter
import com.khooeee.birdsong.ui.theme.Spacing
import java.util.UUID
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.takeWhile
import kotlinx.coroutines.launch

/** With more sessions than this, their matches start collapsed. */
private const val MAX_OPEN_SESSIONS = 5

/** Searches all past and active sessions on the Mac and opens the chosen match. */
@Composable
fun FindInHistoryPage(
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
    val types = rememberShownFindTypes()
    val shownTypes = types.all
    val counts = remember(hits) { hits.groupingBy { FindHitType.of(it.role) }.eachCount() }
    val shownHits = remember(hits, shownTypes) { hits.filter { FindHitType.of(it.role) in shownTypes } }
    val groups = remember(shownHits) { FindHitGroup.group(shownHits) }
    /** Sessions opened or collapsed by hand; the rest follow how many sessions show. */
    var openChoices by remember { mutableStateOf<Map<String, Boolean>>(emptyMap()) }
    var errorMessage by remember { mutableStateOf<String?>(null) }
    var activeSearchId by remember { mutableStateOf<String?>(null) }
    var searchJob by remember { mutableStateOf<Job?>(null) }
    val focusRequester = remember { FocusRequester() }
    val scope = rememberCoroutineScope()

    fun isOpen(sessionId: String) = openChoices[sessionId] ?: (groups.size <= MAX_OPEN_SESSIONS)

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
        openChoices = emptyMap()
        types.hideRevealed()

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
                hits = pending.toList()
            } catch (e: Exception) {
                e.rethrowIfCancelled()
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
    val showToggleAll = !searching && groups.isNotEmpty() && shownHits.size < 1000
    val allCollapsed = groups.isNotEmpty() && groups.none { isOpen(it.sessionId) }

    FullScreenPage("Find in History", onDismiss = onDismiss, dismissLabel = "Close") {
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
        FindTypeButtons(
            shown = shownTypes,
            counts = counts.takeIf { !searching && queryMatches && hits.isNotEmpty() },
            onToggle = types::toggle,
            modifier = Modifier.fillMaxWidth().padding(horizontal = Spacing.l),
        )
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
                        openChoices = openChoices + groups.associate { it.sessionId to allCollapsed }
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
                hits.isEmpty() -> EmptyState("No matches")
                groups.isEmpty() -> HiddenFindMatches(shownTypes, counts, onReveal = types::reveal)
                else -> FindResultsList(
                    groups = groups,
                    isOpen = ::isOpen,
                    query = searchedQuery.orEmpty(),
                    onToggleGroup = { id -> openChoices = openChoices + (id to !isOpen(id)) },
                    onSelect = onSelect,
                )
            }
        }
    }
}
