package com.khooeee.birdsong.transcript

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import com.khooeee.birdsong.sessions.GitHubPullRequest
import com.khooeee.birdsong.sessions.GitHubSnoozeLink
import com.khooeee.birdsong.sessions.LinkSnoozeMenu
import com.khooeee.birdsong.ui.HoldableTextButton

/** A pull request under the title: a text button that opens it, with a long-press menu. */
@Composable
internal fun SessionPullRequestLink(pr: GitHubPullRequest, modifier: Modifier = Modifier) {
    val uriHandler = LocalUriHandler.current
    var menuOpen by remember(pr.url) { mutableStateOf(false) }
    HoldableTextButton(
        pr.label,
        onClick = { uriHandler.openUri(pr.url) },
        onHold = { menuOpen = true },
        holdLabel = "Snooze",
        modifier = modifier,
    ) {
        LinkSnoozeMenu(GitHubSnoozeLink(pr), expanded = menuOpen, onDismiss = { menuOpen = false })
    }
}
