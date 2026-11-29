package com.khooeee.birdsong.files

import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.ui.theme.Spacing

/**
 * Files mode, as on the desktop: the session's working folders beside the open file. Picking a file hides the tree
 * so the editor gets the whole pane; the panel button brings it back.
 */
@Composable
fun FilesPane(files: FileExplorerStore.SessionFiles, modifier: Modifier = Modifier) {
    val editor = files.editor
    var showsTree by rememberSaveable { mutableStateOf(true) }
    /** A file picked while the open one has unsaved edits. */
    var pending by remember { mutableStateOf<String?>(null) }

    val show: (String) -> Unit = { path ->
        if (path != editor.path) editor.open(path)
        showsTree = false
    }
    val open: (String) -> Unit = { path ->
        if (editor.hasChanges && path != editor.path) pending = path else show(path)
    }

    BoxWithConstraints(modifier) {
        val treeWidth = (maxWidth * 0.38f).coerceIn(220.dp, 320.dp)
        Row(Modifier.fillMaxSize()) {
            if (showsTree) {
                FileTree(files.tree, editor.path, onOpenFile = open, Modifier.width(treeWidth).fillMaxHeight())
                VerticalDivider(thickness = Spacing.ink, color = MaterialTheme.colorScheme.onSurface)
            }
            FileEditorPane(editor, showsTree, onToggleTree = { showsTree = !showsTree }, Modifier.weight(1f).fillMaxHeight())
        }
    }

    pending?.let { path ->
        UnsavedChangesDialog(
            fileName = editor.fileName.orEmpty(),
            onSave = {
                pending = null
                editor.save { show(path) }
            },
            onDiscard = {
                pending = null
                show(path)
            },
            onDismiss = { pending = null },
        )
    }
}
