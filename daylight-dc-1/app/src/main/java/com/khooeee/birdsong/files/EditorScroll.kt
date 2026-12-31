package com.khooeee.birdsong.files

import io.github.rosemoe.sora.event.LayoutStateChangeEvent
import io.github.rosemoe.sora.widget.CodeEditor
import kotlin.math.roundToInt

/**
 * The line at the top of the view, and how far down it the view starts as a share of its wrapped height. Unlike
 * pixels, it still names the same text after zooming rewraps the file.
 */
data class EditorScroll(val line: Int, val into: Float)

fun CodeEditor.currentScroll(): EditorScroll {
    val line = firstVisibleLine
    val rowsInto = offsetY.toFloat() / rowHeight - firstRow(line)
    return EditorScroll(line, rowsInto / layout.getRowCountForLine(line).coerceAtLeast(1))
}

/** Scrolls there once the editor has a size and its text is wrapped, which happens in the background. */
fun CodeEditor.restoreScroll(scroll: EditorScroll) {
    var pending = true
    fun apply() {
        // An editor that is still wrapping isn't editable.
        if (!pending || width == 0 || !isEditable) return
        pending = false
        val line = scroll.line.coerceIn(0, text.lineCount - 1)
        val row = firstRow(line) + scroll.into * layout.getRowCountForLine(line)
        val y = (row * rowHeight).roundToInt().coerceIn(0, scrollMaxY)
        // Text always wraps, so there is no sideways scroll to keep.
        scroller.forceFinished(true)
        scroller.startScroll(0, y, 0, 0, 0)
        scroller.abortAnimation()
        invalidate()
    }
    subscribeEvent(LayoutStateChangeEvent::class.java) { _, subscription ->
        apply()
        if (!pending) subscription.unsubscribe()
    }
    post { apply() }
}

/** The wrapped row a line starts on. */
private fun CodeEditor.firstRow(line: Int): Int = layout.getRowIndexForPosition(text.getCharIndex(line, 0))
