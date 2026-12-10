package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.calculateStartPadding
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.sessions.GitHubPullRequest

private const val VisibleLimit = 3

@Composable
internal fun SessionPullRequestLinks(client: BirdsongClient, sessionId: String, urls: List<String>) {
    val links = remember(urls) { urls.mapNotNull(GitHubPullRequest::parse) }
    var managing by remember(sessionId) { mutableStateOf(false) }
    // Less the button's own inset, so the first label starts where message text does.
    val start = TranscriptTextStart - ButtonDefaults.TextButtonContentPadding.calculateStartPadding(LocalLayoutDirection.current)
    Row(
        modifier = Modifier.fillMaxWidth().padding(start = start, end = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        links.take(VisibleLimit).forEach { pr ->
            SessionPullRequestLink(pr, Modifier.weight(1f, fill = false))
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
