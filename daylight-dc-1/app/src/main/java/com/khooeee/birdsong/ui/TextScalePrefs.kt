package com.khooeee.birdsong.ui

import android.content.Context
import android.content.SharedPreferences
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext

private const val PREFS_NAME = "textScale"
private const val KEY_SCALE = "scale"

const val MIN_SCALE = 0.75f
const val MAX_SCALE = 1.5f
const val SCALE_STEP = 0.1f
const val DEFAULT_SCALE = 1.0f

private val LocalTextScale = compositionLocalOf<TextScaleState?> { null }

class TextScalePrefs private constructor(private val prefs: SharedPreferences) {
    var scale: Float
        get() = prefs.getFloat(KEY_SCALE, DEFAULT_SCALE)
        set(value) {
            val clamped = value.coerceIn(MIN_SCALE, MAX_SCALE)
            prefs.edit().putFloat(KEY_SCALE, clamped).apply()
        }

    fun increment(): Float {
        val newScale = (scale + SCALE_STEP).coerceIn(MIN_SCALE, MAX_SCALE)
        scale = newScale
        return newScale
    }

    fun decrement(): Float {
        val newScale = (scale - SCALE_STEP).coerceIn(MIN_SCALE, MAX_SCALE)
        scale = newScale
        return newScale
    }

    fun reset(): Float {
        scale = DEFAULT_SCALE
        return DEFAULT_SCALE
    }

    companion object {
        fun create(context: Context): TextScalePrefs = TextScalePrefs(
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        )
    }
}

@Composable
fun rememberTextScale(): TextScaleState {
    return LocalTextScale.current ?: rememberPersistentTextScale()
}

@Composable
fun ProvideTextScale(state: TextScaleState, content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalTextScale provides state, content = content)
}

@Composable
private fun rememberPersistentTextScale(): TextScaleState {
    val context = LocalContext.current
    val prefs = remember { TextScalePrefs.create(context) }
    var scale by remember { mutableStateOf(prefs.scale) }
    return TextScaleState(
        scale = scale,
        onIncrement = { scale = prefs.increment() },
        onDecrement = { scale = prefs.decrement() },
        onReset = { scale = prefs.reset() }
    )
}

data class TextScaleState(
    val scale: Float,
    val onIncrement: () -> Unit,
    val onDecrement: () -> Unit,
    val onReset: () -> Unit
)