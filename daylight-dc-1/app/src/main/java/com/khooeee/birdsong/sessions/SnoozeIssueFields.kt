package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.input.KeyboardType

/** The issue a snooze waits on to change, with a button that opens it once the URL is valid. */
@Composable
internal fun SnoozeIssueFields(
    url: String,
    onChange: (String) -> Unit,
    onError: (String) -> Unit,
    enabled: Boolean,
) {
    val uriHandler = LocalUriHandler.current
    val issue = GitHubIssue.parse(url)
    OutlinedTextField(
        value = url,
        onValueChange = onChange,
        label = { Text("GitHub issue URL") },
        singleLine = true,
        enabled = enabled,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
        modifier = Modifier.fillMaxWidth(),
    )
    if (issue != null) {
        TextButton(enabled = enabled, onClick = {
            try {
                uriHandler.openUri(issue.url)
            } catch (_: IllegalArgumentException) {
                onError("Couldn't open the issue URL.")
            }
        }) { Text("Open URL") }
    }
}
