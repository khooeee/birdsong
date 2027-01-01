package com.khooeee.birdsong.sessions

import androidx.compose.runtime.Composable

/** The issue a snooze waits on to change, with a button that opens it once the URL is valid. */
@Composable
internal fun SnoozeIssueFields(
    url: String,
    onChange: (String) -> Unit,
    onError: (String) -> Unit,
    enabled: Boolean,
) {
    GitHubUrlField("GitHub issue URL", url, onChange, enabled)
    GitHubLink.issue(url)?.let { issue ->
        OpenUrlButton(issue.url, enabled) { onError("Couldn't open the issue URL.") }
    }
}
