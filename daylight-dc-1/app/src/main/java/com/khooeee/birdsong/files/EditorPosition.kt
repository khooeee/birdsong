package com.khooeee.birdsong.files

/**
 * Where the editor's cursor, selection and scroll were, so coming back to a file lands in the same place.
 * `generation` is the read it belongs to; a position from an earlier read is ignored.
 */
data class EditorPosition(
    val generation: Int,
    val leftLine: Int,
    val leftColumn: Int,
    val rightLine: Int,
    val rightColumn: Int,
    val scrollX: Int,
    val scrollY: Int,
)
