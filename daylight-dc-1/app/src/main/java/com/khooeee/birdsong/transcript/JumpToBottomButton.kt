package com.khooeee.birdsong.transcript

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.theme.Spacing

/** Floats over the end of the transcript while the reader is far above it; a dot marks messages that arrived since. */
@Composable
internal fun JumpToBottomButton(hasNew: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val colors = MaterialTheme.colorScheme
    Box(modifier) {
        OutlinedIconButton(
            onClick = onClick,
            modifier = Modifier.size(48.dp),
            colors = IconButtonDefaults.outlinedIconButtonColors(containerColor = colors.surface, contentColor = colors.onSurface),
            border = BorderStroke(Spacing.ink, colors.onSurface),
        ) {
            Icon(
                BirdsongIcons.ArrowDown,
                contentDescription = if (hasNew) "Jump to bottom, new messages" else "Jump to bottom",
                modifier = Modifier.size(24.dp),
            )
        }
        if (hasNew) {
            // Ringed in the page color so it stands apart from the button's outline without color.
            Box(
                Modifier
                    .align(Alignment.TopEnd)
                    .size(16.dp)
                    .background(colors.primary, CircleShape)
                    .border(2.dp, colors.surface, CircleShape),
            )
        }
    }
}
