package com.khooeee.birdsong.transcript

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.ui.theme.Spacing

/**
 * "Continued with …": a rule across the transcript where Continue with moved the session to another agent.
 * Tapping it opens Turn Details, which shows the brief the new agent got.
 */
@Composable
fun HandoffDivider(text: String, onDetails: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Row(
        Modifier
            .fillMaxWidth()
            .clickable(onClick = onDetails)
            .padding(horizontal = Spacing.l, vertical = Spacing.m),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        HorizontalDivider(Modifier.weight(1f), color = colors.outline)
        Text(
            "$text ›",
            Modifier.padding(horizontal = Spacing.m),
            style = MaterialTheme.typography.labelLarge,
            color = colors.onSurfaceVariant,
        )
        HorizontalDivider(Modifier.weight(1f), color = colors.outline)
    }
}
