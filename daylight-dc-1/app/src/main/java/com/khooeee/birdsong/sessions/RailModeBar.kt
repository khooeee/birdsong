package com.khooeee.birdsong.sessions

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.FilledTonalIconToggleButton
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import com.khooeee.birdsong.root.RailMode
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.theme.Spacing

/**
 * Icons at the top of the rail that switch the detail pane between the session's chat and its files. Both are off
 * until a session is open, since there is nothing to switch.
 */
@Composable
fun RailModeBar(mode: RailMode, enabled: Boolean, onMode: (RailMode) -> Unit) {
    Row(
        Modifier.padding(start = Spacing.s, end = Spacing.s, top = Spacing.s),
        horizontalArrangement = Arrangement.spacedBy(Spacing.xs),
    ) {
        ModeButton(BirdsongIcons.Sessions, "Sessions (Ctrl+Shift+S)", mode == RailMode.Sessions, enabled) {
            onMode(RailMode.Sessions)
        }
        ModeButton(BirdsongIcons.Files, "Files (Ctrl+Shift+E)", mode == RailMode.Files, enabled) {
            onMode(RailMode.Files)
        }
    }
}

@Composable
private fun ModeButton(icon: ImageVector, label: String, selected: Boolean, enabled: Boolean, onClick: () -> Unit) {
    FilledTonalIconToggleButton(checked = selected, onCheckedChange = { onClick() }, enabled = enabled) {
        Icon(icon, contentDescription = label)
    }
}
