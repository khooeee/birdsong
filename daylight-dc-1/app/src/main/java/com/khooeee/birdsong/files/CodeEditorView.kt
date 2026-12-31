package com.khooeee.birdsong.files

import android.graphics.Typeface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.rememberTextScale
import io.github.rosemoe.sora.event.ContentChangeEvent
import io.github.rosemoe.sora.widget.CodeEditor
import io.github.rosemoe.sora.widget.subscribeAlways
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val TEXT_SIZE_SP = 15f

/**
 * Sora's code editor for the open file, with TextMate colours for its language and soft wrap, at the app's zoom. Starts
 * from the kept draft and position when there are some, and keeps them again when it leaves the screen. Key it by file
 * and read.
 */
@Composable
fun CodeEditorView(state: OpenFileState, generation: Int, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val ready by produceState(TextMate.isLoaded) {
        if (!value) {
            withContext(Dispatchers.IO) { TextMate.load(context) }
            value = true
        }
    }
    if (!ready) return EmptyState(loading = true)
    val fileName = state.fileName.orEmpty()
    val textSize = TEXT_SIZE_SP * rememberTextScale().scale
    AndroidView(
        factory = { viewContext ->
            CodeEditor(viewContext).apply {
                setTypefaceText(Typeface.MONOSPACE)
                setTextSize(textSize)
                setWordwrap(true)
                setLineNumberEnabled(TextMate.showsLineNumbers(fileName))
                setColorScheme(TextMate.colorScheme())
                TextMate.language(fileName)?.let(::setEditorLanguage)
                setText(state.draft ?: state.savedText)
                state.position?.takeIf { it.generation == generation }?.let { restorePosition(it) }
                subscribeAlways<ContentChangeEvent> { event ->
                    if (event.action != ContentChangeEvent.ACTION_SET_NEW_TEXT) state.markChanged()
                }
                // Dragging a selection handle or scrollbar must not also swipe the session list.
                setOnTouchListener { view, _ ->
                    if (eventHandler.handlingMotions()) view.parent.requestDisallowInterceptTouchEvent(true)
                    false
                }
                state.liveText = { text.toString() }
                state.replaceText = { newText ->
                    val end = text.lineCount - 1
                    text.replace(0, 0, end, text.getColumnCount(end), newText)
                    setSelection(0, 0)
                }
            }
        },
        onRelease = { editor ->
            state.keepDraft(editor.text.toString(), editor.currentPosition(generation))
            state.liveText = null
            state.replaceText = null
            editor.release()
        },
        // Zooming resizes the open editor; it does nothing right after the factory.
        update = { editor -> editor.resizeText(textSize) },
        modifier = modifier,
    )
}
