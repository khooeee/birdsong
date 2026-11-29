package com.khooeee.birdsong.files

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier

/**
 * Files mode: the session's working folders or its open file, one at a time filling the pane. Picking a file shows
 * it; its back button or Esc shows the folders again, keeping the file's unsaved edits, cursor and scroll.
 */
@Composable
fun FilesPane(files: SessionFiles, modifier: Modifier = Modifier) {
    val editor = files.editor
    /** A file picked while the open one has unsaved edits. */
    var pending by remember { mutableStateOf<String?>(null) }

    val show: (String) -> Unit = { path ->
        if (path != editor.path) editor.open(path)
        files.showsFile = true
    }
    val open: (String) -> Unit = { path ->
        if (editor.hasChanges && path != editor.path) pending = path else show(path)
    }

    if (files.showsFile && editor.path != null) {
        FileEditorPane(editor, onBack = { files.showsFile = false }, modifier = modifier)
    } else {
        FileTree(
            files.tree,
            files.treeList,
            editor,
            onOpenFile = open,
            onShowFile = { files.showsFile = true },
            modifier = modifier,
        )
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
