package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.sessions.GitHubPullRequest
import com.khooeee.birdsong.ui.theme.Spacing

private const val VisibleLimit = 3

@Composable
internal fun SessionPullRequestLinks(client: BirdsongClient, sessionId: String, urls: List<String>) {
    val links = remember(urls) { urls.mapNotNull(GitHubPullRequest::parse) }
    val uriHandler = LocalUriHandler.current
    var managing by remember(sessionId) { mutableStateOf(false) }
    Row(
        // The wide start clears the collapsed rail's expand notch, which floats at this height.
        modifier = Modifier.fillMaxWidth().padding(start = Spacing.xxxl, end = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        links.take(VisibleLimit).forEach { pr ->
            TextButton(onClick = { uriHandler.openUri(pr.url) }, modifier = Modifier.weight(1f, fill = false)) {
                Text(pr.label, maxLines = 1, overflow = TextOverflow.MiddleEllipsis)
            }
        }
        TextButton(onClick = { managing = true }) {
            val overflow = links.size - VisibleLimit
            Text(when {
                overflow > 0 -> "+${overflow} more"
                links.isEmpty() -> "Add PR link"
                else -> "Manage"
            })
        }
    }
    if (managing) SessionPullRequestsDialog(client, sessionId, links, onDismiss = { managing = false })
}
