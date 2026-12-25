package com.khooeee.birdsong.find

import android.content.Context
import android.content.SharedPreferences
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext

private const val KEY_TYPES = "types"

/** Which types of match show: the choice saved on this tablet, plus any revealed for the current search only. */
class ShownFindTypes(private val prefs: SharedPreferences) {
    /** Starts from the last choice, or only messages before the first one. */
    private var saved by mutableStateOf(
        prefs.getStringSet(KEY_TYPES, null)
            ?.let { names -> FindHitType.entries.filterTo(mutableSetOf()) { it.name in names } }
            ?: setOf(FindHitType.Messages),
    )
    private var revealed by mutableStateOf(emptySet<FindHitType>())

    val all: Set<FindHitType> get() = saved + revealed

    fun toggle(type: FindHitType) {
        val shown = type in all
        saved = if (shown) saved - type else saved + type
        revealed = revealed - type
        prefs.edit().putStringSet(KEY_TYPES, saved.mapTo(mutableSetOf()) { it.name }).apply()
    }

    fun reveal(type: FindHitType) {
        revealed = revealed + type
    }

    fun hideRevealed() {
        revealed = emptySet()
    }
}

@Composable
fun rememberShownFindTypes(): ShownFindTypes {
    val context = LocalContext.current
    return remember { ShownFindTypes(context.getSharedPreferences("findHistory", Context.MODE_PRIVATE)) }
}
