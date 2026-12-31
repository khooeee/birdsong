package com.khooeee.birdsong.ui

import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput

/** Keeps sideways drags on a text field from also showing or hiding the session list. */
fun Modifier.keepSidewaysDrags(): Modifier =
    pointerInput(Unit) { detectHorizontalDragGestures { change, _ -> change.consume() } }
