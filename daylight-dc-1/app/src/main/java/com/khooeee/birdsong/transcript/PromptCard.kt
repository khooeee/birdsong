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
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.ui.theme.Spacing

/**
 * A prompt or mid-turn steering message, outlined in ink rather than shaded (a light fill washes out on reflective
 * LCD), with Copy and Turn Details at the bottom right.
 */
@Composable
fun PromptCard(text: String, queued: Boolean = false, modifier: Modifier = Modifier, onDetails: () -> Unit) {
    val textScale = rememberTextScale()
    Column(
        modifier
            .fillMaxWidth()
            .padding(horizontal = Spacing.l, vertical = Spacing.s)
            .border(Spacing.ink, MaterialTheme.colorScheme.onSurface, MaterialTheme.shapes.large)
            .padding(start = Spacing.l, end = Spacing.xs, top = Spacing.l),
    ) {
        SelectionContainer(Modifier.padding(end = Spacing.m)) {
            Text(text, style = scaledBodyLarge(textScale.scale))
        }
        if (queued) {
            Text("Queued", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        TurnActions(text, onDetails)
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