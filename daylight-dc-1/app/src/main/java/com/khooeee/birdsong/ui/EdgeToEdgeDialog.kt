package com.khooeee.birdsong.ui

import androidx.compose.runtime.Composable
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties

/**
 * A dialog window over the whole screen; [content] keeps clear of the system bars and the on-screen keyboard with
 * `safeDrawingPadding`. A tap outside doesn't close it. Back calls [onDismiss], unless [dismissEnabled] is false.
 */
@Composable
fun EdgeToEdgeDialog(onDismiss: () -> Unit, dismissEnabled: Boolean, content: @Composable () -> Unit) {
    Dialog(
        onDismissRequest = { if (dismissEnabled) onDismiss() },
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false,
            dismissOnClickOutside = false,
        ),
        content = content,
    )
}
