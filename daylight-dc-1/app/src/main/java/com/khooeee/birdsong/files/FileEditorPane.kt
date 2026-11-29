package com.khooeee.birdsong.files

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.ContentScale
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.PaneHeader
import com.khooeee.birdsong.ui.theme.Spacing

/** The open file: its name, the tree toggle and Save, then the editor, the image, or why it can't be shown. */
@Composable
fun FileEditorPane(editor: OpenFileState, showsTree: Boolean, onToggleTree: () -> Unit, modifier: Modifier = Modifier) {
    val display = editor.display
    Column(modifier) {
        val subtitle = when {
            editor.hasChanges -> "Unsaved changes"
            else -> editor.path?.substringBeforeLast('/')
        }
        PaneHeader(editor.fileName ?: "Files", subtitle) {
            IconButton(onClick = onToggleTree) {
                Icon(BirdsongIcons.PanelLeft, contentDescription = if (showsTree) "Hide folders" else "Show folders")
            }
            if (display is OpenFileState.Display.Text) {
                TextButton(onClick = { editor.save() }, enabled = editor.hasChanges && !editor.saving) {
                    Text(if (editor.saving) "Saving…" else "Save")
                }
            }
        }
        if (editor.conflict) ConflictBar(onReload = editor::reload, onOverwrite = { editor.save(overwrite = true) })
        Box(Modifier.weight(1f)) {
            when (display) {
                null -> EmptyState("No file open", if (showsTree) "Pick a file in the folders." else "Show the folders to pick a file.")
                OpenFileState.Display.Loading -> EmptyState(loading = true)
                is OpenFileState.Display.Text -> key(editor.path, display.generation) {
                    CodeEditorView(editor, Modifier.fillMaxSize())
                }
                is OpenFileState.Display.Image -> Image(
                    display.bitmap,
                    contentDescription = editor.fileName,
                    modifier = Modifier.fillMaxSize().padding(Spacing.l),
                    contentScale = ContentScale.Fit,
                )
                is OpenFileState.Display.Message -> EmptyState(display.text, display.detail)
            }
        }
    }
}
