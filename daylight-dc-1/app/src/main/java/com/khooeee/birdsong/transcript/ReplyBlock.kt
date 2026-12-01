package com.khooeee.birdsong.transcript

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.markdown.MarkdownText
import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.ui.scaledBy

/** A turn's reply (or what the agent is doing), with Copy and Turn Details at the bottom right, as on the desktop. */
@Composable
fun ReplyBlock(turn: RemoteTurn, onDetails: (turnId: String, atEnd: Boolean) -> Unit) {
    val reply = turn.assistant?.takeIf { it.isNotEmpty() }
    val running = turn.status == RemoteTurn.Status.Running
    val textScale = rememberTextScale()
    Column(Modifier.fillMaxWidth().padding(start = 32.dp, end = 20.dp, top = 12.dp)) {
        reply?.let {
            SelectionContainer { MarkdownText(it, style = MaterialTheme.typography.bodyLarge, scale = textScale.scale) }
        }
        if (running) {
            // In the reply's place, or under it as its next paragraph, at MarkdownText's paragraph gap.
            ThinkingLabel(
                style = MaterialTheme.typography.bodyLarge.scaledBy(textScale.scale),
                modifier = Modifier.padding(top = if (reply == null) 0.dp else 12.dp),
            )
        } else if (reply == null) {
            Text(
                if (turn.status == RemoteTurn.Status.Stopped) "Stopped" else "No reply",
                modifier = Modifier.padding(top = 4.dp),
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        TurnActions(reply) { onDetails(turn.id, true) }
    }
}