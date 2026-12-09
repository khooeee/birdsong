package com.khooeee.birdsong.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** A pane's title bar: an optional back button, a one-line title (at [titleStart] when there's no back button), an optional subtitle, actions at the end, and a divider below unless [divider] is false. */
@Composable
fun PaneHeader(
    title: String,
    subtitle: String?,
    navigation: (@Composable () -> Unit)? = null,
    titleStart: Dp = 20.dp,
    divider: Boolean = true,
    actions: @Composable RowScope.() -> Unit = {},
) {
    Column {
        Row(
            Modifier.heightIn(min = 64.dp).padding(start = if (navigation != null) 8.dp else titleStart, end = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            navigation?.invoke()
            Column(Modifier.weight(1f).padding(vertical = 8.dp)) {
                Text(title, style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                subtitle?.let {
                    Text(
                        it,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
            actions()
        }
        if (divider) HorizontalDivider()
    }
}
