package com.khooeee.birdsong.files

import android.util.TypedValue
import io.github.rosemoe.sora.widget.CodeEditor

/** Changes the text size in place, keeping the text at the top of the view there. */
fun CodeEditor.resizeText(sizeSp: Float) {
    val size = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sizeSp, resources.displayMetrics)
    if (size == textSizePx) return
    // While the text is still wrapping, an earlier scroll is waiting to be restored; that one is right, this isn't.
    val scroll = if (isEditable) currentScroll() else null
    textSizePx = size
    scroll?.let(::restoreScroll)
}
