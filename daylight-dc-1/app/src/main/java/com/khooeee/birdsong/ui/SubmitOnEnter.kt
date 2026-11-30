package com.khooeee.birdsong.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type

/**
 * Enter runs [onSubmit]; Shift+Enter falls through to insert a newline. Enter presses are consumed either way so no
 * newline sneaks in; [enabled] only gates the submit, matching the field's confirm button. Works with hardware and
 * on-screen keyboards. Key repeat while holding Enter submits once.
 */
@Composable
fun Modifier.submitOnEnter(enabled: Boolean = true, onSubmit: () -> Unit): Modifier {
    val currentOnSubmit by rememberUpdatedState(onSubmit)
    return onPreviewKeyEvent { event ->
        val isEnter = event.key == Key.Enter || event.key == Key.NumPadEnter
        if (!isEnter || event.isShiftPressed) return@onPreviewKeyEvent false
        if (event.type == KeyEventType.KeyDown && enabled && event.nativeKeyEvent.repeatCount == 0) currentOnSubmit()
        true
    }
}
