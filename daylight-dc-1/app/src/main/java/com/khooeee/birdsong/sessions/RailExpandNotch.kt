package com.khooeee.birdsong.sessions

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.theme.Spacing

// About the footprint of the rail's 24dp collapse glyph, so the pair reads as one control.
private val NotchWidth = 24.dp
private val NotchHeight = 40.dp
private val NotchCorners = RoundedCornerShape(topEnd = 8.dp, bottomEnd = 8.dp)

// The mode bar above the top bar: its top margin plus 3dp pill padding around 48dp buttons.
private val ModeBarHeight = Spacing.m + 54.dp

/** Top offset that centers the notch on the rail's collapse button: the mode bar, half the 48dp top bar, minus half the notch. */
private val NotchTop = ModeBarHeight + 24.dp - NotchHeight / 2f

/** The collapsed rail: a small tab floating on the left edge at the collapse button's height that restores the session list. */
@Composable
fun RailExpandNotch(
    onExpand: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier
            .padding(top = NotchTop)
            .size(NotchWidth, NotchHeight)
            .clip(NotchCorners)
            .background(MaterialTheme.colorScheme.surfaceBright)
            .border(Spacing.ink, MaterialTheme.colorScheme.onSurface, NotchCorners)
            .clickable(role = Role.Button, onClick = onExpand),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            BirdsongIcons.ChevronRight,
            contentDescription = "Expand session list",
            modifier = Modifier.size(20.dp),
            tint = MaterialTheme.colorScheme.onSurface,
        )
    }
}
