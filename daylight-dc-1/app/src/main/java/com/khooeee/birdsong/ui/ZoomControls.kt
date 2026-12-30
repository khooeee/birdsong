package com.khooeee.birdsong.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import kotlinx.coroutines.delay
import kotlin.math.roundToInt

private const val INDICATOR_MILLIS = 1500L

/**
 * Header zoom out / zoom in buttons for transcript, session list and Usage dialog text.
 * Any change, by button or shortcut, briefly shows the new size beneath them.
 */
@Composable
fun ZoomControls(textScale: TextScaleState) {
    var shown by remember { mutableStateOf(false) }
    var lastScale by remember { mutableFloatStateOf(textScale.scale) }
    // Restarts on every change, so the indicator stays up until the changes stop. Opening a session shows nothing.
    LaunchedEffect(textScale.scale) {
        if (textScale.scale == lastScale) return@LaunchedEffect
        lastScale = textScale.scale
        shown = true
        delay(INDICATOR_MILLIS)
        shown = false
    }

    Box {
        Row {
            IconButton(onClick = textScale.onDecrement, enabled = textScale.canDecrement) {
                Icon(BirdsongIcons.ZoomOut, contentDescription = "Zoom out")
            }
            IconButton(onClick = textScale.onIncrement, enabled = textScale.canIncrement) {
                Icon(BirdsongIcons.ZoomIn, contentDescription = "Zoom in")
            }
        }
        if (shown) ZoomIndicator((textScale.scale * 100).roundToInt())
    }
}
