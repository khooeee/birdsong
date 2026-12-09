package com.khooeee.birdsong.transcript

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.images.ImageViewerDialog
import com.khooeee.birdsong.images.TranscriptImages
import com.khooeee.birdsong.markdown.MarkdownText
import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.ui.scaledBy
import com.khooeee.birdsong.ui.theme.Spacing

/**
 * A turn's reply (or what the agent is doing), with Copy and Turn Details at the bottom right, as on the desktop.
 * While the turn runs, the chevron gives way to a tappable Thinking line.
 */
@Composable
fun ReplyBlock(
    client: BirdsongClient,
    turn: RemoteTurn,
    buildablePlanId: String?,
    onBuild: (eventId: String) -> Unit,
    onDetails: (turnId: String, atEnd: Boolean) -> Unit,
    bookmark: (@Composable () -> Unit)? = null,
) {
    var viewer by remember(turn.id) { mutableStateOf<List<String>?>(null) }
    var startIndex by remember(turn.id) { mutableStateOf(0) }
    val reply = turn.assistant?.takeIf { it.isNotEmpty() }
    val running = turn.status == RemoteTurn.Status.Running
    val textScale = rememberTextScale()
    val openDetails = { onDetails(turn.id, true) }
    Column(Modifier.fillMaxWidth().padding(start = TranscriptTextStart, end = 20.dp, top = 12.dp)) {
        reply?.let {
            SelectionContainer { MarkdownText(it, style = MaterialTheme.typography.bodyLarge, scale = textScale.scale) }
        }
        if (running) {
            // In the reply's place, or under it as its next paragraph, at MarkdownText's paragraph gap.
            // The whole row opens Turn Details, like the desktop's Thinking.
            Box(
                Modifier
                    .padding(top = if (reply == null) 0.dp else 12.dp)
                    .fillMaxWidth()
                    .clickable(onClickLabel = "Turn Details", onClick = openDetails),
            ) {
                ThinkingLabel(style = MaterialTheme.typography.bodyLarge.scaledBy(textScale.scale))
            }
        } else if (reply == null) {
            Text(
                if (turn.status == RemoteTurn.Status.Stopped) "Stopped" else "No reply",
                modifier = Modifier.padding(top = 4.dp),
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        if (!running) {
            TranscriptImages(client, turn.imageNames.orEmpty()) { name, names ->
                startIndex = names.indexOf(name).coerceAtLeast(0)
                viewer = names
            }
        }
        if (!running) {
            turn.plan?.let { plan ->
                Button(
                    onClick = { onBuild(plan.eventId) },
                    modifier = Modifier.padding(top = Spacing.m),
                    enabled = plan.eventId == buildablePlanId,
                ) {
                    Text("Build")
                }
            }
        }
        TurnActions(reply, onDetails = openDetails.takeUnless { running }, bookmark = bookmark)
    }
    viewer?.let { names -> ImageViewerDialog(client, names, startIndex) { viewer = null } }
}
