package com.khooeee.birdsong.files

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.PaneHeader
import com.khooeee.birdsong.ui.theme.Spacing

/** The session's working folders on the Mac as a tree: tap a folder to open or close it, a file to edit it. */
@Composable
fun FileTree(tree: FileTreeState, selectedPath: String?, onOpenFile: (String) -> Unit, modifier: Modifier = Modifier) {
    LaunchedEffect(tree) { tree.start() }
    Column(modifier) {
        PaneHeader("Working Folders", subtitle = null) {
            IconButton(onClick = tree::refresh) { Icon(Icons.Filled.Refresh, contentDescription = "Refresh") }
        }
        val roots = tree.roots
        val error = tree.rootsError
        when {
            roots == null && error != null -> EmptyState("Couldn't load the folders", error)
            roots == null -> EmptyState(loading = true)
            roots.isEmpty() -> EmptyState("No working folders", "Add one in Files on your Mac.")
            else -> LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(vertical = Spacing.xs)) {
                items(tree.rows(), key = { it.key }) { row ->
                    FileTreeRow(row, selected = row.kind == TreeRow.Kind.File && row.path == selectedPath) {
                        if (row.kind == TreeRow.Kind.File) onOpenFile(row.path) else tree.toggle(row.path)
                    }
                }
            }
        }
    }
}
