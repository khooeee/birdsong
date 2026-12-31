package com.khooeee.birdsong.systemload

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.khooeee.birdsong.model.SystemLoad
import com.khooeee.birdsong.ui.theme.Spacing

/** The Mac's CPU and memory use, under the connection name. Tap for which sessions use it. */
@Composable
fun SystemLoadMeter(load: SystemLoad, onClick: () -> Unit) {
    val style = MaterialTheme.typography.bodyMedium
    Row(
        Modifier
            .fillMaxWidth()
            .clickable(onClickLabel = "Show what is using CPU and memory", onClick = onClick)
            .padding(horizontal = Spacing.l, vertical = Spacing.s),
        horizontalArrangement = Arrangement.spacedBy(Spacing.l),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        LoadValue("CPU ${load.cpu.percent}%", load.cpu.level, style)
        LoadValue("Mem ${load.memory.percent}%", load.memory.level, style)
    }
}
