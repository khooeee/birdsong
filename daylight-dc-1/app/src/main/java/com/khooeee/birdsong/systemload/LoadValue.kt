package com.khooeee.birdsong.systemload

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.khooeee.birdsong.model.SystemLoad

/** One number of the meter. The screen has no color, so a high one is bold and a critical one is inverted too. */
@Composable
fun LoadValue(text: String, level: SystemLoad.Level, style: TextStyle) {
    val colors = MaterialTheme.colorScheme
    val critical = level == SystemLoad.Level.Critical
    val shade = if (critical) {
        Modifier.clip(MaterialTheme.shapes.extraSmall).background(colors.onSurface).padding(horizontal = 4.dp)
    } else {
        Modifier
    }
    Text(
        text,
        modifier = shade,
        style = style,
        fontWeight = if (level == SystemLoad.Level.Normal) FontWeight.Normal else FontWeight.Bold,
        color = if (critical) colors.surface else colors.onSurface,
        maxLines = 1,
    )
}
