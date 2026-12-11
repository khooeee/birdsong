package com.khooeee.birdsong.files

import android.graphics.BitmapFactory
import android.util.Base64
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import com.khooeee.birdsong.model.FileContent
import com.khooeee.birdsong.network.FileClient
import com.khooeee.birdsong.ui.UserAlert
import kotlin.coroutines.cancellation.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** The file open in one session's editor, and its unsaved text while the editor is off screen. */
class OpenFileState(
    private val files: FileClient,
    private val sessionId: String,
    private val scope: CoroutineScope,
    private val onAlert: (UserAlert) -> Unit,
) {
    sealed interface Display {
        data object Loading : Display
        /** `generation` changes on every read, so the editor starts again from the new text. */
        data class Text(val generation: Int) : Display
        data class Image(val bitmap: ImageBitmap) : Display
        data class Message(val text: String, val detail: String? = null) : Display
    }

    var path by mutableStateOf<String?>(null)
        private set
    var display by mutableStateOf<Display?>(null)
        private set
    var hasChanges by mutableStateOf(false)
        private set
    var saving by mutableStateOf(false)
        private set
    /** The file changed on the Mac since it was read, so the last save was refused. */
    var conflict by mutableStateOf(false)
        private set

    /** The text as last read or saved. */
    var savedText = ""
        private set
    /** Unsaved text kept while the editor isn't on screen; the editor starts from it when it comes back. */
    var draft: String? = null
        private set
    /** Where the editor was when it last left the screen. */
    var position: EditorPosition? = null
        private set
    /** Reads the on-screen editor's text; null while no editor shows this file. */
    var liveText: (() -> String)? = null
    /** Replaces the on-screen editor's text as one undoable edit; null while no editor shows this file. */
    var replaceText: ((String) -> Unit)? = null

    val fileName: String? get() = path?.substringAfterLast('/')
    val isJson: Boolean get() = path.orEmpty().endsWith(".json", ignoreCase = true)

    private var baseMtimeMs: Double? = null
    private var generation by mutableIntStateOf(0)
    private var readJob: Job? = null

    fun open(path: String) {
        this.path = path
        reload()
    }

    /** Reads the file again, dropping unsaved edits. */
    fun reload() {
        val path = path ?: return
        readJob?.cancel()
        hasChanges = false
        conflict = false
        draft = null
        position = null
        display = Display.Loading
        readJob = scope.launch {
            display = try {
                show(files.read(path, sessionId))
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Display.Message("Couldn't open this file", e.message)
            }
        }
    }

    fun markChanged() {
        hasChanges = true
    }

    /** Called as the editor leaves the screen. */
    fun keepDraft(text: String, position: EditorPosition) {
        if (hasChanges) draft = text
        this.position = position
    }

    /** `overwrite` saves over changes made on the Mac since this file was read. */
    fun save(overwrite: Boolean = false, onSaved: () -> Unit = {}) {
        val path = path ?: return
        if (saving || display !is Display.Text || !hasChanges) return
        val text = currentText()
        saving = true
        scope.launch {
            try {
                val result = files.write(path, text, if (overwrite) null else baseMtimeMs, sessionId)
                if (!result.ok) {
                    conflict = true
                    return@launch
                }
                baseMtimeMs = result.mtimeMs
                savedText = text
                conflict = false
                hasChanges = currentText() != text
                if (!hasChanges) draft = null
                onSaved()
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                onAlert(UserAlert("Couldn't save ${fileName.orEmpty()}", e.message.orEmpty()))
            } finally {
                saving = false
            }
        }
    }

    /** Lays out the JSON on screen, indented or on one line. Invalid JSON stays as it is and alerts why. */
    fun formatJson(pretty: Boolean) {
        val text = liveText?.invoke() ?: return
        try {
            val formatted = JsonFormatter(text, pretty).format()
            if (formatted != text) replaceText?.invoke(formatted)
        } catch (e: IllegalArgumentException) {
            onAlert(UserAlert("Couldn't format ${fileName.orEmpty()}", e.message.orEmpty()))
        }
    }

    private fun currentText(): String = liveText?.invoke() ?: draft ?: savedText

    private suspend fun show(content: FileContent): Display = when (content.kind) {
        FileContent.Kind.Text -> {
            savedText = content.text.orEmpty()
            baseMtimeMs = content.mtimeMs
            generation += 1
            Display.Text(generation)
        }
        FileContent.Kind.Image ->
            decode(content.dataUrl.orEmpty())?.let { Display.Image(it) } ?: Display.Message("Can't preview this image")
        FileContent.Kind.Binary -> Display.Message("Binary file", sizeText(content.size))
        FileContent.Kind.TooLarge -> Display.Message("Too large to open", sizeText(content.size))
        FileContent.Kind.Missing -> Display.Message("This file no longer exists")
    }

    private suspend fun decode(dataUrl: String): ImageBitmap? = withContext(Dispatchers.Default) {
        val bytes = runCatching { Base64.decode(dataUrl.substringAfter(','), Base64.DEFAULT) }.getOrNull()
        bytes?.let { BitmapFactory.decodeByteArray(it, 0, it.size)?.asImageBitmap() }
    }

    private fun sizeText(size: Long?): String? = size?.let {
        if (it >= 1_000_000) "%.1f MB".format(it / 1_000_000.0) else "${(it + 999) / 1000} KB"
    }
}
