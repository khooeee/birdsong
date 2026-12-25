package com.khooeee.birdsong.find

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.FindInSessionsHit
import com.khooeee.birdsong.ui.BirdsongIcons
import com.khooeee.birdsong.ui.theme.Spacing

/** The Find in History matches under a collapsible row per session. */
@Composable
internal fun FindResultsList(
    groups: List<FindHitGroup>,
    isOpen: (String) -> Boolean,
    query: String,
    onToggleGroup: (String) -> Unit,
    onSelect: (FindInSessionsHit) -> Unit,
) {
    val context = LocalContext.current
    LazyColumn(Modifier.fillMaxSize()) {
        for (group in groups) {
            val open = isOpen(group.sessionId)
            item(key = "group:${group.sessionId}", contentType = "group") {
                Row(
                    Modifier
                        .fillMaxWidth()
                        .clickable { onToggleGroup(group.sessionId) }
                        .padding(horizontal = Spacing.l, vertical = Spacing.m),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(Spacing.s),
                ) {
                    Icon(
                        if (open) BirdsongIcons.ChevronDown else BirdsongIcons.ChevronRight,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Text(
                        group.title,
                        modifier = Modifier.weight(1f),
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                    if (!open) {
                        group.hits.firstOrNull()?.let { first ->
                            Text(
                                formatTimestamp(context, first.at),
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
                HorizontalDivider()
            }
            if (open) {
                itemsIndexed(
                    group.hits,
                    key = { index, hit -> "${hit.sessionId}:${hit.eventId}:$index" },
                    contentType = { _, _ -> "hit" },
                ) { _, hit ->
                    FindHitRow(hit, query) { onSelect(hit) }
                    HorizontalDivider()
                }
            }
        }
    }
}
