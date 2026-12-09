package com.khooeee.birdsong.sessions

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.ui.BirdsongIcons

/** The collapsed rail: a slim tappable strip that restores the session list. */
@Composable
fun RailExpandStrip(
    onExpand: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier
            .width(48.dp)
            .fillMaxHeight()
            .clickable(role = Role.Button, onClick = onExpand),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            BirdsongIcons.ChevronRight,
            contentDescription = "Expand session list",
            tint = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}
