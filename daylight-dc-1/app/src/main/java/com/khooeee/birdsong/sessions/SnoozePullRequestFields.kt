package com.khooeee.birdsong.sessions

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

/** The pull request a snooze waits on: one of the session's, or a pasted link. */
@Composable
internal fun SnoozePullRequestFields(
    choices: List<GitHubLink>,
    selectedUrl: String?,
    pastedUrl: String,
    pullRequest: GitHubLink?,
    onSelect: (String) -> Unit,
    onPaste: (String) -> Unit,
    onError: (String) -> Unit,
    enabled: Boolean,
) {
    if (choices.isNotEmpty()) {
        Text("Pull request")
        ChoiceButton(
            choices.firstOrNull { it.url == selectedUrl }?.label ?: "Paste a URL…",
            choices.map { it.label } + "Paste a URL…",
            enabled = enabled,
        ) { index -> onSelect(choices.getOrNull(index)?.url.orEmpty()) }
    }
    if (selectedUrl.isNullOrEmpty()) {
        GitHubUrlField("GitHub pull request URL", pastedUrl, onPaste, enabled)
    }
    if (pullRequest != null) {
        OpenUrlButton(pullRequest.url, enabled) { onError("Couldn't open the pull request URL.") }
    }
}
