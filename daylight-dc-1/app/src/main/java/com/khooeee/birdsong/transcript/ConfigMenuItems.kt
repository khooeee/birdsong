package com.khooeee.birdsong.transcript

import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.khooeee.birdsong.model.ConfigPickers

/**
 * A picker's menu: the current choice checked, headed groups, and, under the model, the settings that belong to
 * it, like the desktop.
 */
@Composable
fun ConfigMenuItems(
    category: ConfigCategory,
    pickers: Result<ConfigPickers>?,
    describe: (Throwable) -> String,
    onPick: (configId: String, value: String?) -> Unit,
) {
    val loaded = pickers?.getOrNull()
    when {
        pickers == null -> Disabled("Loading…")
        loaded == null -> Disabled("Couldn't load choices: ${describe(pickers.exceptionOrNull()!!)}")
        else -> {
            val options = loaded.options.filter { it.category == category.raw }
            if (options.isEmpty()) return Disabled("No choices from the agent")
            options.forEach { ConfigChoiceItems(it, onPick = onPick) }
            if (category == ConfigCategory.Model) {
                loaded.options.filter { it.category == "model_config" }.forEach { setting ->
                    HorizontalDivider()
                    ConfigChoiceItems(setting, title = setting.name, onPick = onPick)
                }
            }
        }
    }
}

@Composable
private fun Disabled(text: String) {
    DropdownMenuItem(text = { Text(text) }, enabled = false, onClick = {})
}
