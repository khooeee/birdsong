package com.khooeee.birdsong.ui

import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.isSpecified

/** This style at the reader's text scale: size, line height and tracking grow together. */
fun TextStyle.scaledBy(scale: Float): TextStyle = if (scale == 1f) this else copy(
    fontSize = fontSize.scaledBy(scale),
    lineHeight = lineHeight.scaledBy(scale),
    letterSpacing = letterSpacing.scaledBy(scale),
)

private fun TextUnit.scaledBy(scale: Float): TextUnit = if (isSpecified) this * scale else this
