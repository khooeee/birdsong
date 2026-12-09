package com.khooeee.birdsong.transcript

import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.isSpecified

/**
 * The height of a one-line outlined text field in this style: its line height plus Material's 16dp padding above and
 * below, and at least the field's minimum height. Grows with the reader's text scale and the system font size.
 */
@Composable
fun oneLineFieldHeight(textStyle: TextStyle): Dp {
    val line = if (textStyle.lineHeight.isSpecified) textStyle.lineHeight else textStyle.fontSize
    val lineHeight = with(LocalDensity.current) { line.toDp() }
    return maxOf(lineHeight + FieldPadding * 2, OutlinedTextFieldDefaults.MinHeight)
}

private val FieldPadding = 16.dp
