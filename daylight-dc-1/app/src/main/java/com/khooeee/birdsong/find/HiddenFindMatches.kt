package com.khooeee.birdsong.find

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.ui.EmptyState
import com.khooeee.birdsong.ui.theme.Spacing

/** Stands in for the results when every match is of a hidden type, and offers to show them for this search. */
@Composable
internal fun HiddenFindMatches(
    shown: Set<FindHitType>,
    counts: Map<FindHitType, Int>,
    onReveal: (FindHitType) -> Unit,
) {
    if (shown.isEmpty()) {
        EmptyState("Turn on Messages, Thoughts or Tools to see matches.")
        return
    }
    Column(
        Modifier.fillMaxSize(),
        verticalArrangement = Arrangement.spacedBy(Spacing.m, Alignment.CenterVertically),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        val searched = FindHitType.entries.filter { it in shown }.joinToString(" or ") { it.label.lowercase() }
        Text("No matches in $searched", style = MaterialTheme.typography.titleMedium)
        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.s)) {
            for (type in FindHitType.entries) {
                val count = counts[type] ?: continue
                if (type in shown) continue
                OutlinedButton(onClick = { onReveal(type) }) { Text("Show ${"%,d".format(count)} in ${type.label}") }
            }
        }
    }
}
