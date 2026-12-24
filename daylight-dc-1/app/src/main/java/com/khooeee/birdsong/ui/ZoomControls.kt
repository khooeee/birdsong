package com.khooeee.birdsong.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import kotlinx.coroutines.delay
import kotlin.math.roundToInt

private const val INDICATOR_MILLIS = 1500L

/** Header zoom out / zoom in buttons for transcript and session list text; each press briefly shows the new size beneath them. */
@Composable
fun ZoomControls(textScale: TextScaleState) {
    var shown by remember { mutableStateOf(false) }
    var presses by remember { mutableIntStateOf(0) }
    // Restarts on every press, so the indicator stays up until the presses stop.
    LaunchedEffect(presses) {
        delay(INDICATOR_MILLIS)
        shown = false
    }
    val zoom = { change: () -> Unit ->
        change()
        shown = true
        presses++
    }

    Box {
        Row {
            IconButton(onClick = { zoom(textScale.onDecrement) }, enabled = textScale.canDecrement) {
                Icon(BirdsongIcons.ZoomOut, contentDescription = "Zoom out")
            }
            IconButton(onClick = { zoom(textScale.onIncrement) }, enabled = textScale.canIncrement) {
                Icon(BirdsongIcons.ZoomIn, contentDescription = "Zoom in")
            }
        }
        if (shown) ZoomIndicator((textScale.scale * 100).roundToInt())
    }
}
