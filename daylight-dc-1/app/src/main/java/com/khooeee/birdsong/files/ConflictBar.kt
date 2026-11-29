package com.khooeee.birdsong.files

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.ui.theme.Spacing

/** Shown when a save was refused because the file changed on the Mac: reload it, or save over it. */
@Composable
fun ConflictBar(onReload: () -> Unit, onOverwrite: () -> Unit) {
    Column {
        Row(
            Modifier.fillMaxWidth().padding(start = Spacing.xl, end = Spacing.s, top = Spacing.xs, bottom = Spacing.xs),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                "Changed on your Mac since you opened it.",
                modifier = Modifier.weight(1f),
                style = MaterialTheme.typography.bodyMedium,
            )
            TextButton(onClick = onReload) { Text("Reload") }
            TextButton(onClick = onOverwrite) { Text("Overwrite") }
        }
        HorizontalDivider()
    }
}
