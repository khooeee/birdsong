package com.khooeee.birdsong.transcript

import android.provider.Settings
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight

/// The desktop "Thinking" word in the reply's [style]. The DC-1 shows no color, so the sweep is ink on the muted gray.
@Composable
fun ThinkingLabel(style: TextStyle, modifier: Modifier = Modifier) {
    val base = MaterialTheme.colorScheme.onSurfaceVariant
    val textStyle = style.copy(fontWeight = FontWeight.Medium)
    if (animationsRemoved()) {
        Text("Thinking", modifier = modifier, style = textStyle, color = base)
        return
    }
    // thinking.css: a gradient 2.5 words wide slides right by 1.5 words, so its highlight crosses left to right.
    val shift by rememberInfiniteTransition().animateFloat(
        initialValue = -1.5f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(tween(durationMillis = 1800, easing = LinearEasing)),
    )
    var width by remember { mutableFloatStateOf(0f) }
    val brush = if (width > 0f) {
        Brush.linearGradient(
            0.35f to base,
            0.5f to MaterialTheme.colorScheme.onSurface,
            0.65f to base,
            start = Offset(width * shift, 0f),
            end = Offset(width * (shift + 2.5f), 0f),
        )
    } else {
        SolidColor(base)
    }
    Text(
        "Thinking",
        modifier = modifier,
        style = textStyle.copy(brush = brush),
        onTextLayout = { layout ->
            val measured = layout.size.width.toFloat()
            if (measured != width) width = measured
        },
    )
}

@Composable
private fun animationsRemoved(): Boolean {
    val resolver = LocalContext.current.contentResolver
    return Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
}
