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

/** The open file filling the pane: back to the folders, its name, Format (JSON) and Save, then the editor, the image, or why not. */
@Composable
fun FileEditorPane(editor: OpenFileState, onBack: () -> Unit, modifier: Modifier = Modifier) {
    val display = editor.display
    Column(modifier) {
        val subtitle = when {
            editor.hasChanges -> "Unsaved changes"
            else -> editor.path?.substringBeforeLast('/')
        }
        val back: @Composable () -> Unit = {
            IconButton(onClick = onBack) { Icon(BirdsongIcons.ChevronLeft, contentDescription = "Folders") }
        }
        PaneHeader(editor.fileName ?: "Files", subtitle, navigation = back) {
            if (display is OpenFileState.Display.Text) {
                if (editor.isJson) FormatJsonButton(onFormat = editor::formatJson)
                TextButton(onClick = { editor.save() }, enabled = editor.hasChanges && !editor.saving) {
                    Text(if (editor.saving) "Saving…" else "Save")
                }
            }
        }
        if (editor.conflict) ConflictBar(onReload = editor::reload, onOverwrite = { editor.save(overwrite = true) })
        Box(Modifier.weight(1f)) {
            when (display) {
                null, OpenFileState.Display.Loading -> EmptyState(loading = true)
                is OpenFileState.Display.Text -> key(editor.path, display.generation) {
                    CodeEditorView(editor, display.generation, Modifier.fillMaxSize())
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
