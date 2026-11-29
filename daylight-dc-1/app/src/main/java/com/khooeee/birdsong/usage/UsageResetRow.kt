package com.khooeee.birdsong.usage

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.model.UsageResetCredit

/** One earned reset: its title, when it expires, and a button that asks before it is spent. */
@Composable
fun UsageResetRow(credit: UsageResetCredit, busy: Boolean, onUse: (UsageResetCredit) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(credit.title, style = MaterialTheme.typography.bodyMedium)
            Text(
                resetExpiryText(credit.expiresAt),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        TextButton(enabled = !busy, onClick = { onUse(credit) }) { Text("Use reset") }
    }
}
