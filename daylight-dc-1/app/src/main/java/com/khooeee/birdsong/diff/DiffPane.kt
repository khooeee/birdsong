package com.khooeee.birdsong.diff

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import com.khooeee.birdsong.model.GitDiffFile
import com.khooeee.birdsong.model.GitDiffScope
import com.khooeee.birdsong.model.GitDiffSnapshot
import com.khooeee.birdsong.network.DiffClient
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.CancellationException

private data class SelectedFile(val root: String, val file: GitDiffFile)

@Composable
fun DiffPane(client: DiffClient, sessionId: String, modifier: Modifier = Modifier) {
    var scope by rememberSaveable { mutableStateOf(GitDiffScope.All) }
    var attempt by remember { mutableIntStateOf(0) }
    var snapshot by remember(scope) { mutableStateOf<GitDiffSnapshot?>(null) }
    var failure by remember(scope) { mutableStateOf<String?>(null) }
    var loading by remember(scope) { mutableStateOf(true) }
    var selected by remember { mutableStateOf<SelectedFile?>(null) }
    val listState = key(scope) { rememberLazyListState() }

    LaunchedEffect(client, sessionId, scope, attempt) {
        loading = true
        failure = null
        try {
            snapshot = client.snapshot(sessionId, scope)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            failure = e.message ?: "Unknown error"
        }
        loading = false
    }

    BackHandler(enabled = selected != null) { selected = null }
    val open = selected
    if (open != null) {
        DiffPatchPane(client, sessionId, open.root, open.file, scope, onBack = { selected = null }, modifier = modifier)
        return
    }

    Column(modifier) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = Spacing.m, vertical = Spacing.xs),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
        ) {
            SingleChoiceSegmentedButtonRow(Modifier.weight(1f)) {
                GitDiffScope.entries.forEachIndexed { index, option ->
                    SegmentedButton(
                        selected = scope == option,
                        onClick = { scope = option },
                        shape = SegmentedButtonDefaults.itemShape(index, GitDiffScope.entries.size),
                        icon = {},
                        label = { Text(option.label, maxLines = 1) },
                    )
                }
            }
            IconButton(onClick = { attempt++ }, enabled = !loading) {
                Icon(Icons.Filled.Refresh, contentDescription = "Refresh Git changes")
            }
        }
        HorizontalDivider()
        Box(Modifier.weight(1f)) {
            val current = snapshot
            when {
                failure != null -> EmptyState("Couldn't load Git changes", failure)
                current == null -> EmptyState(loading = true)
                current.repositories.isEmpty() && current.errors.isEmpty() ->
                    EmptyState("No Git repositories", "Add a Git working folder in Files on your Mac.")
                else -> ChangedFiles(current, listState) { root, file -> selected = SelectedFile(root, file) }
            }
        }
    }
}

@Composable
private fun ChangedFiles(snapshot: GitDiffSnapshot, listState: LazyListState, onFile: (String, GitDiffFile) -> Unit) {
    LazyColumn(Modifier.fillMaxSize(), state = listState, contentPadding = PaddingValues(bottom = Spacing.l)) {
        snapshot.repositories.forEach { repo ->
            item(key = "repository:${repo.root}") {
                Column(Modifier.padding(horizontal = Spacing.m, vertical = Spacing.s)) {
                    Text(repo.root, style = MaterialTheme.typography.titleSmall)
                    Text(repo.branch.ifEmpty { "No commits" }, style = MaterialTheme.typography.bodySmall)
                }
                HorizontalDivider()
            }
            if (repo.files.isEmpty()) {
                item { DiffListMessage("No changes to review.") }
            }
            items(repo.files, key = { repo.root to it.path }, contentType = { "changed-file" }) { file ->
                Row(
                    Modifier.fillMaxWidth().clickable(role = Role.Button) { onFile(repo.root, file) }
                        .padding(horizontal = Spacing.m, vertical = Spacing.s),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(Spacing.s),
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(file.displayPath, style = MaterialTheme.typography.bodyMedium)
                        Text(file.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Icon(BirdsongIcons.ChevronRight, contentDescription = null)
                }
                HorizontalDivider()
            }
        }
        items(snapshot.errors) { DiffListMessage(it) }
    }
}

@Composable
private fun DiffListMessage(message: String) {
    Text(
        message,
        modifier = Modifier.padding(horizontal = Spacing.m, vertical = Spacing.s),
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}
