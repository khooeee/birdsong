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
import com.khooeee.birdsong.markdown.LinkedText
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.ui.scaledBy
import com.khooeee.birdsong.ui.theme.Spacing

/**
 * A prompt or mid-turn steering message, outlined in ink rather than shaded (a light fill washes out on reflective
 * LCD), with Copy and Turn Details at the bottom right.
 */
@Composable
fun PromptCard(
    text: String,
    queued: Boolean = false,
    modifier: Modifier = Modifier,
    bookmark: (@Composable () -> Unit)? = null,
    onDetails: () -> Unit,
) {
    val textScale = rememberTextScale()
    Column(
        modifier
            .fillMaxWidth()
            .padding(horizontal = Spacing.l, vertical = Spacing.s)
            .border(Spacing.ink, MaterialTheme.colorScheme.onSurface, MaterialTheme.shapes.large)
            .padding(start = Spacing.l, end = Spacing.xs, top = Spacing.l),
    ) {
        SelectionContainer(Modifier.padding(end = Spacing.m)) {
            LinkedText(text, style = MaterialTheme.typography.bodyLarge.scaledBy(textScale.scale))
        }
        if (queued) {
            Text("Queued", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        TurnActions(text, onDetails, bookmark)
    }
}
