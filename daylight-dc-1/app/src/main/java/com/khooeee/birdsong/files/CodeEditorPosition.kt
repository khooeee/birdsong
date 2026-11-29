package com.khooeee.birdsong.files

import io.github.rosemoe.sora.event.LayoutStateChangeEvent
import io.github.rosemoe.sora.widget.CodeEditor
import io.github.rosemoe.sora.widget.subscribeAlways

/** The editor's cursor, selection and scroll for the read `generation`. */
fun CodeEditor.currentPosition(generation: Int): EditorPosition = cursor.let {
    EditorPosition(generation, it.leftLine, it.leftColumn, it.rightLine, it.rightColumn, offsetX, offsetY)
}

/**
 * Puts the cursor back at once, and the scroll once the editor is laid out. Wrapped text can be laid out in the
 * background, so a scroll that doesn't fit yet is tried again when that layout finishes.
 */
fun CodeEditor.restorePosition(position: EditorPosition) {
    val lastLine = text.lineCount - 1
    val leftLine = position.leftLine.coerceIn(0, lastLine)
    val leftColumn = position.leftColumn.coerceIn(0, text.getColumnCount(leftLine))
    val rightLine = position.rightLine.coerceIn(0, lastLine)
    val rightColumn = position.rightColumn.coerceIn(0, text.getColumnCount(rightLine))
    if (leftLine == rightLine && leftColumn == rightColumn) {
        setSelection(leftLine, leftColumn, false)
    } else {
        setSelectionRegion(leftLine, leftColumn, rightLine, rightColumn, false)
    }

    var pending = true
    /** False when it couldn't run yet because the editor has no size. */
    fun scroll(): Boolean {
        if (!pending || width == 0) return false
        val x = position.scrollX.coerceIn(0, scrollMaxX.coerceAtLeast(0))
        val y = position.scrollY.coerceIn(0, scrollMaxY.coerceAtLeast(0))
        scroller.forceFinished(true)
        scroller.startScroll(offsetX, offsetY, x - offsetX, y - offsetY, 0)
        scroller.abortAnimation()
        invalidate()
        pending = x < position.scrollX || y < position.scrollY
        return true
    }
    // Once the full layout is in, the scroll is as close as it gets; stop so later re-layouts don't move it.
    subscribeAlways<LayoutStateChangeEvent> { event ->
        if (!event.isLayoutBusy && scroll()) pending = false
    }
    post { scroll() }
}
