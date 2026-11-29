package com.khooeee.birdsong.files

import android.graphics.Typeface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import com.khooeee.birdsong.ui.EmptyState
import io.github.rosemoe.sora.event.ContentChangeEvent
import io.github.rosemoe.sora.widget.CodeEditor
import io.github.rosemoe.sora.widget.subscribeAlways
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Sora's code editor for the open file, with TextMate colours for its language and soft wrap. Starts from the kept
 * draft when there is one, and keeps the text as a draft again when it leaves the screen. Key it by file and read.
 */
@Composable
fun CodeEditorView(state: OpenFileState, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val ready by produceState(TextMate.isLoaded) {
        if (!value) {
            withContext(Dispatchers.IO) { TextMate.load(context) }
            value = true
        }
    }
    if (!ready) return EmptyState(loading = true)
    val fileName = state.fileName.orEmpty()
    AndroidView(
        factory = { viewContext ->
            CodeEditor(viewContext).apply {
                setTypefaceText(Typeface.MONOSPACE)
                setTextSize(15f)
                setWordwrap(true)
                setLineNumberEnabled(TextMate.showsLineNumbers(fileName))
                setColorScheme(TextMate.colorScheme())
                TextMate.language(fileName)?.let(::setEditorLanguage)
                setText(state.draft ?: state.savedText)
                subscribeAlways<ContentChangeEvent> { event ->
                    if (event.action != ContentChangeEvent.ACTION_SET_NEW_TEXT) state.markChanged()
                }
                state.liveText = { text.toString() }
            }
        },
        onRelease = { editor ->
            state.keepDraft(editor.text.toString())
            state.liveText = null
            editor.release()
        },
        modifier = modifier,
    )
}
