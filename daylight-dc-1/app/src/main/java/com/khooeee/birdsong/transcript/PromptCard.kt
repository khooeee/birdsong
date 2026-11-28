package com.khooeee.birdsong.transcript

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.sp
import com.khooeee.birdsong.model.RemoteTurn
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.ui.theme.Spacing

/**
 * A turn's prompt, outlined in ink rather than shaded (a light fill washes out on reflective LCD), with Copy and
 * Turn Details at the bottom right.
 */
@Composable
fun PromptCard(turn: RemoteTurn, onDetails: (turnId: String, atEnd: Boolean) -> Unit) {
    val textScale = rememberTextScale()
    Column(
        Modifier
            .fillMaxWidth()
            .padding(horizontal = Spacing.l, vertical = Spacing.s)
            .border(Spacing.ink, MaterialTheme.colorScheme.onSurface, MaterialTheme.shapes.large)
            .padding(start = Spacing.l, end = Spacing.xs, top = Spacing.l),
    ) {
        SelectionContainer(Modifier.padding(end = Spacing.m)) {
            Text(turn.user, style = scaledBodyLarge(textScale.scale))
        }
        if (turn.queued == true) {
            Text("Queued", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        TurnActions(turn.user) { onDetails(turn.id, false) }
    }
}

@Composable
private fun scaledBodyLarge(scale: Float): TextStyle {
    val base = MaterialTheme.typography.bodyLarge
    return base.copy(
        fontSize = base.fontSize * scale,
        lineHeight = base.lineHeight * scale,
    )
}