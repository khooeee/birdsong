package com.khooeee.birdsong.sessions

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.root.RailMode
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.theme.Spacing

/** The desktop's segmented mode control, with tablet-sized touch targets. */
@Composable
fun RailModeBar(mode: RailMode, enabled: Boolean, onMode: (RailMode) -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .padding(start = Spacing.s, end = Spacing.s, top = Spacing.m)
            .background(MaterialTheme.colorScheme.onSurface.copy(alpha = 0.06f), RoundedCornerShape(13.dp))
            .padding(3.dp)
            .selectableGroup(),
        horizontalArrangement = Arrangement.spacedBy(2.dp),
    ) {
        ModeButton(BirdsongIcons.Sessions, "Sessions (Ctrl+Shift+S)", mode == RailMode.Sessions, enabled) {
            onMode(RailMode.Sessions)
        }
        ModeButton(BirdsongIcons.Files, "Files (Ctrl+Shift+E)", mode == RailMode.Files, enabled) {
            onMode(RailMode.Files)
        }
        ModeButton(BirdsongIcons.Diff, "Diff (Ctrl+Shift+D)", mode == RailMode.Diff, enabled) {
            onMode(RailMode.Diff)
        }
    }
}

@Composable
private fun RowScope.ModeButton(
    icon: ImageVector,
    label: String,
    selected: Boolean,
    enabled: Boolean,
    onClick: () -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    val tint = if (selected) colors.onSurface else colors.onSurfaceVariant
    Box(
        Modifier
            .weight(1f)
            .heightIn(min = 48.dp)
            .shadow(if (selected) 2.dp else 0.dp, MaterialTheme.shapes.small, clip = true)
            .background(if (selected) colors.surfaceBright else Color.Transparent)
            .selectable(selected = selected, enabled = enabled, role = Role.Tab, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            icon,
            contentDescription = null,
            modifier = Modifier.size(18.dp),
            tint = tint.copy(alpha = if (enabled) 1f else 0.4f),
        )
    }
}
