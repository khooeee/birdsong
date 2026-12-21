package com.khooeee.birdsong.transcript

import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextOverflow
import com.khooeee.birdsong.sessions.GitHubPullRequest
import com.khooeee.birdsong.sessions.GitHubSnoozeLink
import com.khooeee.birdsong.sessions.LinkSnoozeMenu

/** A pull request under the title: a text button that opens it, with a long-press menu, which TextButton lacks. */
@Composable
internal fun SessionPullRequestLink(pr: GitHubPullRequest, modifier: Modifier = Modifier) {
    val uriHandler = LocalUriHandler.current
    var menuOpen by remember(pr.url) { mutableStateOf(false) }
    Box(
        modifier
            .minimumInteractiveComponentSize()
            .clip(ButtonDefaults.textShape)
            .combinedClickable(
                role = Role.Button,
                onLongClickLabel = "Snooze",
                onLongClick = { menuOpen = true },
                onClick = { uriHandler.openUri(pr.url) },
            )
            .defaultMinSize(ButtonDefaults.MinWidth, ButtonDefaults.MinHeight)
            .padding(ButtonDefaults.TextButtonContentPadding),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            pr.label,
            style = MaterialTheme.typography.labelLarge,
            color = MaterialTheme.colorScheme.primary,
            maxLines = 1,
            overflow = TextOverflow.MiddleEllipsis,
        )
        LinkSnoozeMenu(GitHubSnoozeLink(pr), expanded = menuOpen, onDismiss = { menuOpen = false })
    }
}
