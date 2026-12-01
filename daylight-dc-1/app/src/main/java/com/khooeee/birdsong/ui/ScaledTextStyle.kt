package com.khooeee.birdsong.ui

import androidx.compose.ui.text.TextStyle

/** This style at the reader's text scale: size, line height and tracking grow together. */
fun TextStyle.scaledBy(scale: Float): TextStyle = if (scale == 1f) this else copy(
    fontSize = fontSize * scale,
    lineHeight = lineHeight * scale,
    letterSpacing = letterSpacing * scale,
)
