package com.khooeee.birdsong.sessions

import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalUriHandler

/** Opens [url] in the browser. [onFailure] runs when no app can. */
@Composable
internal fun OpenUrlButton(url: String, enabled: Boolean, onFailure: () -> Unit) {
    val uriHandler = LocalUriHandler.current
    TextButton(enabled = enabled, onClick = {
        try {
            uriHandler.openUri(url)
        } catch (_: IllegalArgumentException) {
            onFailure()
        }
    }) { Text("Open URL") }
}
