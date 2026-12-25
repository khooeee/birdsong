package com.khooeee.birdsong.find

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.ui.theme.Spacing

/** The Messages, Thoughts and Tools buttons under the search box. Pass null [counts] while there are no results to count. */
@Composable
internal fun FindTypeButtons(
    shown: Set<FindHitType>,
    counts: Map<FindHitType, Int>?,
    onToggle: (FindHitType) -> Unit,
    modifier: Modifier = Modifier,
) {
    FlowRow(modifier, horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
        for (type in FindHitType.entries) {
            FilterChip(
                selected = type in shown,
                onClick = { onToggle(type) },
                label = { Text(if (counts == null) type.label else "${type.label} ${"%,d".format(counts[type] ?: 0)}") },
            )
        }
    }
}
