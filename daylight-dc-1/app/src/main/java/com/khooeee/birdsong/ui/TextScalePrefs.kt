package com.khooeee.birdsong.ui

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext

private const val PREFS_NAME = "textScale"
private const val KEY_SCALE = "scale"

private const val MIN_SCALE = 0.75f
private const val MAX_SCALE = 1.5f
private const val SCALE_STEP = 0.1f
private const val DEFAULT_SCALE = 1.0f

private val LocalTextScale = compositionLocalOf<TextScaleState?> { null }

/**
 * The one saved scale for the whole app's text: the theme applies it, and the zoom buttons and shortcuts change it.
 * The state only changes with the scale, so readers skip recomposing on unrelated updates.
 */
@Composable
fun rememberTextScale(): TextScaleState {
    LocalTextScale.current?.let { return it }
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE) }
    fun savedScale() = prefs.getFloat(KEY_SCALE, DEFAULT_SCALE)
    var scale by remember { mutableFloatStateOf(savedScale()) }
    return remember(scale) {
        fun save(value: Float) {
            scale = value.coerceIn(MIN_SCALE, MAX_SCALE)
            prefs.edit().putFloat(KEY_SCALE, scale).apply()
        }
        TextScaleState(
            scale,
            onIncrement = { save(savedScale() + SCALE_STEP) },
            onDecrement = { save(savedScale() - SCALE_STEP) },
            onReset = { save(DEFAULT_SCALE) },
        )
    }
}

@Composable
fun ProvideTextScale(state: TextScaleState, content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalTextScale provides state, content = content)
}

data class TextScaleState(
    val scale: Float,
    val onIncrement: () -> Unit,
    val onDecrement: () -> Unit,
    val onReset: () -> Unit,
) {
    val canIncrement get() = scale < MAX_SCALE
    val canDecrement get() = scale > MIN_SCALE
}
