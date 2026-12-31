package com.khooeee.birdsong.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties

/**
 * A page that takes over the whole screen: a title bar with [dismissLabel] at the start and [actions] at the end, then
 * [content]. The page stops above the on-screen keyboard, so the title bar's buttons are never covered. Back works
 * like the dismiss button; both are off while [dismissEnabled] is false.
 */
@Composable
fun FullScreenPage(
    title: String,
    onDismiss: () -> Unit,
    subtitle: String? = null,
    dismissEnabled: Boolean = true,
    dismissLabel: String = "Cancel",
    actions: @Composable RowScope.() -> Unit = {},
    content: @Composable ColumnScope.() -> Unit,
) {
    Dialog(
        onDismissRequest = { if (dismissEnabled) onDismiss() },
        // Not fitting system windows makes the window full screen and leaves the keyboard to safeDrawingPadding.
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false,
            dismissOnClickOutside = false,
        ),
    ) {
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(Modifier.safeDrawingPadding()) {
                PaneHeader(
                    title,
                    subtitle = subtitle,
                    navigation = { TextButton(enabled = dismissEnabled, onClick = onDismiss) { Text(dismissLabel) } },
                    actions = actions,
                )
                content()
            }
        }
    }
}
