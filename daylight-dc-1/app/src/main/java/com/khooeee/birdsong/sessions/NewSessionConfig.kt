package com.khooeee.birdsong.sessions

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import com.khooeee.birdsong.model.ConfigOption
import com.khooeee.birdsong.model.ConfigPickers
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.ServerError
import com.khooeee.birdsong.network.rethrowIfCancelled
import com.khooeee.birdsong.transcript.ConfigCategory
import kotlin.time.Duration.Companion.milliseconds
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.filterNotNull

/**
 * The model, effort and speed [agent] starts with in New Session, from its last choices on the Mac. The model determines
 * which efforts and speeds are available, so picking one asks the Mac again. Picking either of those needs no round trip.
 */
@Stable
class NewSessionConfig(private val client: BirdsongClient, private val agent: SessionAgent) {
    var model by mutableStateOf<ConfigOption?>(null)
        private set
    var effort by mutableStateOf<ConfigOption?>(null)
        private set

    /** Null when the model has no speeds. */
    var speed by mutableStateOf<ConfigOption?>(null)
        private set

    /** Kept across models, since one without speeds hides the choice. */
    private var pickedSpeed: String? = null

    /** The picked model, until the Mac answers with its efforts. */
    var pendingModel by mutableStateOf<String?>(null)
        private set
    var loading by mutableStateOf(false)
        private set
    var error by mutableStateOf<String?>(null)
        private set

    /** False without a full folder path, and for older Macs, which still create sessions with the agent's defaults. */
    var available by mutableStateOf(false)
        private set

    fun pickModel(value: String) {
        pendingModel = value
    }

    fun pickEffort(value: String) {
        effort = effort?.copy(currentValue = value)
    }

    fun pickSpeed(value: String) {
        pickedSpeed = value
        speed = speed?.copy(currentValue = value)
    }

    /** Loads the choices for a folder and MCP servers, then again for each picked model, until cancelled. */
    suspend fun follow(cwd: String, mcpServersOff: List<String>?) {
        error = null
        available = cwd.startsWith("/")
        loading = available
        if (!available) return
        // Let folder edits and changes to the Mac's suggested folder and MCP servers settle.
        delay(250.milliseconds)
        load(cwd, mcpServersOff)
        snapshotFlow { pendingModel }.filterNotNull().collect { load(cwd, mcpServersOff) }
    }

    private suspend fun load(cwd: String, mcpServersOff: List<String>?) {
        val wanted = pendingModel
        loading = true
        error = null
        try {
            apply(client.newSessionConfig(agent, cwd, mcpServersOff, wanted ?: model?.currentValue), wanted)
        } catch (e: Exception) {
            e.rethrowIfCancelled()
            if (e is ServerError && e.status == 404 && e.serverMessage == "Not found") {
                available = false
            } else {
                error = "Couldn't load the model, effort and speed. ${e.message.orEmpty()}"
            }
        }
        // Skipped when cancelled: the next follow() has already taken over these. A model picked meanwhile, from a menu
        // left open, loads next.
        if (pendingModel == wanted) pendingModel = null
        loading = false
    }

    private fun apply(pickers: ConfigPickers, wanted: String?) {
        val newModel = pickers.options.firstOrNull { it.category == ConfigCategory.Model.raw }
        if (wanted != null && newModel?.currentValue != wanted) {
            error = "That model is no longer available."
            return
        }
        val newEffort = pickers.options.firstOrNull { it.category == ConfigCategory.Effort.raw }
        // The same model keeps the picked effort while it's still offered.
        val kept = effort?.currentValue?.takeIf { value ->
            newModel?.currentValue == model?.currentValue &&
                newEffort?.groups.orEmpty().any { group -> group.choices.any { it.value == value } }
        }
        effort = if (kept != null) newEffort?.copy(currentValue = kept) else newEffort
        val newSpeed = pickers.options.firstOrNull { it.category == ConfigCategory.Speed.raw }
        val offered = newSpeed?.groups.orEmpty().any { group -> group.choices.any { it.value == pickedSpeed } }
        speed = if (offered) newSpeed?.copy(currentValue = pickedSpeed.orEmpty()) else newSpeed
        model = newModel
    }
}
