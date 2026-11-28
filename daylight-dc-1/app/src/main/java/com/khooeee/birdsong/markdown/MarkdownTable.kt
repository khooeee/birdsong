package com.khooeee.birdsong.markdown

import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.style.TextAlign

/** A GFM table with styled cells; every body row has one cell per header cell. */
data class MarkdownTable(
    val header: List<AnnotatedString>,
    val alignments: List<TextAlign>,
    val rows: List<List<AnnotatedString>>,
)
