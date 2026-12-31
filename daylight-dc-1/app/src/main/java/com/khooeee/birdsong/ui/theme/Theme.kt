package com.khooeee.birdsong.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import com.khooeee.birdsong.ui.ProvideTextScale
import com.khooeee.birdsong.ui.rememberTextScale
import com.khooeee.birdsong.ui.scaledBy

/** Ink on paper: the DC-1's Live Paper screen shows no color, so every state reads in black, white and grays. */
private val Paper = lightColorScheme(
    primary = Color.Black,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE6E6E6),
    onPrimaryContainer = Color.Black,
    secondary = Color(0xFF3A3A3A),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFE6E6E6),
    onSecondaryContainer = Color.Black,
    tertiary = Color(0xFF3A3A3A),
    onTertiary = Color.White,
    background = Color.White,
    onBackground = Color.Black,
    surface = Color.White,
    surfaceBright = Color.White,
    onSurface = Color.Black,
    surfaceVariant = Color(0xFFEDEDED),
    onSurfaceVariant = Color(0xFF4A4A4A),
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color(0xFFF7F7F7),
    surfaceContainer = Color(0xFFF2F2F2),
    surfaceContainerHigh = Color(0xFFEDEDED),
    surfaceContainerHighest = Color(0xFFE6E6E6),
    outline = Color(0xFF6E6E6E),
    outlineVariant = Color(0xFFCCCCCC),
    error = Color.Black,
    onError = Color.White,
    errorContainer = Color(0xFFE6E6E6),
    onErrorContainer = Color.Black,
)

private val Night = darkColorScheme(
    primary = Color.White,
    onPrimary = Color.Black,
    primaryContainer = Color(0xFF333333),
    onPrimaryContainer = Color.White,
    secondary = Color(0xFFCFCFCF),
    onSecondary = Color.Black,
    secondaryContainer = Color(0xFF333333),
    onSecondaryContainer = Color.White,
    tertiary = Color(0xFFCFCFCF),
    onTertiary = Color.Black,
    background = Color.Black,
    onBackground = Color.White,
    surface = Color.Black,
    surfaceBright = Color(0xFF2B2B2B),
    onSurface = Color.White,
    surfaceVariant = Color(0xFF262626),
    onSurfaceVariant = Color(0xFFBDBDBD),
    surfaceContainerLowest = Color.Black,
    surfaceContainerLow = Color(0xFF121212),
    surfaceContainer = Color(0xFF1A1A1A),
    surfaceContainerHigh = Color(0xFF222222),
    surfaceContainerHighest = Color(0xFF2B2B2B),
    outline = Color(0xFF9A9A9A),
    outlineVariant = Color(0xFF444444),
    error = Color.White,
    onError = Color.Black,
    errorContainer = Color(0xFF333333),
    onErrorContainer = Color.White,
)

/** The app's colors, shapes and type. All text is at the reader's zoom here, so screens never scale their own. */
@Composable
fun BirdsongTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    val textScale = rememberTextScale()
    val typography = remember(textScale.scale) { Typography.scaledBy(textScale.scale) }
    ProvideTextScale(textScale) {
        MaterialTheme(colorScheme = if (darkTheme) Night else Paper, typography = typography, shapes = Shapes, content = content)
    }
}
