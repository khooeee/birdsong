package com.khooeee.birdsong.share

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.khooeee.birdsong.ui.PaneHeader

/**
 * The share window over the app you shared from: a Birdsong title bar with Cancel and [actions], then [content]. It
 * stays above the on-screen keyboard. A tap outside doesn't close it, so a half-written note isn't lost; Back works
 * like Cancel, and both are off while [dismissEnabled] is false.
 */
@Composable
fun ShareWindow(
    title: String,
    subtitle: String?,
    onDismiss: () -> Unit,
    dismissEnabled: Boolean = true,
    actions: @Composable RowScope.() -> Unit = {},
    content: @Composable ColumnScope.() -> Unit,
) {
    Dialog(
        onDismissRequest = { if (dismissEnabled) onDismiss() },
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false,
            dismissOnClickOutside = false,
        ),
    ) {
        Box(Modifier.fillMaxSize().safeDrawingPadding().padding(24.dp), contentAlignment = Alignment.Center) {
            Surface(Modifier.widthIn(max = 720.dp).fillMaxWidth(), shape = MaterialTheme.shapes.large) {
                Column {
                    PaneHeader(
                        title,
                        subtitle,
                        navigation = { TextButton(enabled = dismissEnabled, onClick = onDismiss) { Text("Cancel") } },
                        actions = actions,
                    )
                    content()
                }
            }
        }
    }
}
