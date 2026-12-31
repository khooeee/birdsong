package com.khooeee.birdsong.files

import io.github.rosemoe.sora.widget.CodeEditor

/** The editor's cursor, selection and scroll for the read `generation`. */
fun CodeEditor.currentPosition(generation: Int): EditorPosition = cursor.let {
    EditorPosition(generation, it.leftLine, it.leftColumn, it.rightLine, it.rightColumn, currentScroll())
}

/** Puts the cursor back at once, and the scroll once the editor is laid out. */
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
    restoreScroll(position.scroll)
}
