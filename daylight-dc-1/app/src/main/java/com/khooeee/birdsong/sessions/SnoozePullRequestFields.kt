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

@Composable
internal fun SnoozePullRequestFields(
    choices: List<GitHubPullRequest>,
    selectedUrl: String?,
    pastedUrl: String,
    pullRequest: GitHubPullRequest?,
    onSelect: (String) -> Unit,
    onPaste: (String) -> Unit,
    onError: (String) -> Unit,
    enabled: Boolean,
) {
    val uriHandler = LocalUriHandler.current
    if (choices.isNotEmpty()) {
        Text("Pull request")
        ChoiceButton(
            choices.firstOrNull { it.url == selectedUrl }?.label ?: "Paste a URL…",
            choices.map { it.label } + "Paste a URL…",
            enabled = enabled,
        ) { index -> onSelect(choices.getOrNull(index)?.url.orEmpty()) }
    }
    if (selectedUrl.isNullOrEmpty()) {
        OutlinedTextField(
            value = pastedUrl,
            onValueChange = onPaste,
            label = { Text("GitHub pull request URL") },
            singleLine = true,
            enabled = enabled,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri),
            modifier = Modifier.fillMaxWidth(),
        )
    }
    if (pullRequest != null) {
        TextButton(enabled = enabled, onClick = {
            try {
                uriHandler.openUri(pullRequest.url)
            } catch (_: IllegalArgumentException) {
                onError("Couldn't open the pull request URL.")
            }
        }) { Text("Open URL") }
    }
}
