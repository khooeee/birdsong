package com.khooeee.birdsong.diff

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import com.khooeee.birdsong.model.GitDiffFile
import com.khooeee.birdsong.model.GitDiffScope
import com.khooeee.birdsong.model.GitFilePatch
import com.khooeee.birdsong.model.GitFilePatch.Kind
import com.khooeee.birdsong.network.DiffClient
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.theme.Spacing
import kotlinx.coroutines.CancellationException

@Composable
internal fun DiffPatchPane(
    client: DiffClient,
    sessionId: String,
    root: String,
    file: GitDiffFile,
    scope: GitDiffScope,
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var fullContext by remember { mutableStateOf(false) }
    var attempt by remember { mutableIntStateOf(0) }
    var patch by remember(fullContext, attempt) { mutableStateOf<GitFilePatch?>(null) }
    var failure by remember(fullContext, attempt) { mutableStateOf<String?>(null) }

    LaunchedEffect(client, sessionId, root, file, scope, fullContext, attempt) {
        try {
            patch = client.patch(sessionId, root, file, scope, fullContext)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            failure = e.message ?: "Unknown error"
        }
    }

    Column(modifier) {
        Row(
            Modifier.fillMaxWidth().padding(end = Spacing.s),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
        ) {
            IconButton(onClick = onBack) { Icon(BirdsongIcons.ChevronLeft, contentDescription = "Back to changed files") }
            Text(
                file.displayPath,
                modifier = Modifier.weight(1f),
                style = MaterialTheme.typography.titleMedium,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            if (fullContext || patch?.hunks?.isNotEmpty() == true) {
                TextButton(onClick = { fullContext = !fullContext }) {
                    Text(if (fullContext) "Changed lines" else "Full context")
                }
            }
        }
        HorizontalDivider()
        val current = patch
        when {
            failure != null -> Box(Modifier.fillMaxSize()) {
                EmptyState("Couldn't load this diff", failure)
                TextButton(onClick = { attempt++ }, modifier = Modifier.align(Alignment.BottomCenter).padding(Spacing.m)) {
                    Text("Retry")
                }
            }
            current == null -> EmptyState(loading = true)
            else -> PatchLines(current)
        }
    }
}

@Composable
private fun PatchLines(patch: GitFilePatch) {
    val digits = remember(patch) {
        val last = patch.hunks.asSequence().flatMap { it.lines.asSequence() }
            .maxOfOrNull { maxOf(it.oldLine ?: 0, it.newLine ?: 0) }
        (last ?: 0).toString().length
    }
    LazyColumn(Modifier.fillMaxSize()) {
        patch.note?.let { note -> item { PatchMessage(note) } }
        patch.hunks.forEach { hunk ->
            item(contentType = "hunk") { PatchMessage(hunk.heading, heading = true) }
            items(hunk.lines, contentType = { "line" }) { PatchLine(it, digits) }
        }
    }
}

@Composable
private fun PatchMessage(text: String, heading: Boolean = false) {
    val background = if (heading) MaterialTheme.colorScheme.surfaceContainerHighest else MaterialTheme.colorScheme.surface
    Text(
        text,
        modifier = Modifier.fillMaxWidth().background(background).padding(horizontal = Spacing.s, vertical = Spacing.xs),
        style = MaterialTheme.typography.bodyMedium,
        fontFamily = FontFamily.Monospace,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
}

@Composable
private fun PatchLine(line: GitFilePatch.Line, digits: Int) {
    if (line.kind == Kind.Note) {
        PatchMessage(line.text)
        return
    }
    val colors = MaterialTheme.colorScheme
    val background = when (line.kind) {
        Kind.Added -> colors.surfaceContainer
        Kind.Removed -> colors.surfaceContainerHighest
        else -> colors.surface
    }
    val marker = when (line.kind) {
        Kind.Added -> "+"
        Kind.Removed -> "−"
        else -> " "
    }
    val old = line.oldLine?.toString().orEmpty().padStart(digits)
    val new = line.newLine?.toString().orEmpty().padStart(digits)
    val style = MaterialTheme.typography.bodyMedium.copy(fontFamily = FontFamily.Monospace)
    Row(
        Modifier.fillMaxWidth().background(background).padding(horizontal = Spacing.s),
        horizontalArrangement = Arrangement.spacedBy(Spacing.s),
    ) {
        Text("$old $new", style = style, color = colors.onSurfaceVariant)
        Text(marker, style = style, fontWeight = FontWeight.Bold)
        Text(line.text, modifier = Modifier.weight(1f), style = style)
    }
}
