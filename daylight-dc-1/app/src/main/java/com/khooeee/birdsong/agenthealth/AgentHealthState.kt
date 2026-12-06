package com.khooeee.birdsong.agenthealth

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.khooeee.birdsong.model.AgentHealth
import com.khooeee.birdsong.model.AgentUpdates
import com.khooeee.birdsong.model.SessionAgent
import com.khooeee.birdsong.network.BirdsongClient
import com.khooeee.birdsong.network.EventSubscription
import com.khooeee.birdsong.network.RemoteEvent
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

/**
 * The Agent Health dialog's data: each agent's CLI read fresh on demand, and updates followed live. Update runs on the
 * Mac and its result arrives on the stream, so a tablet that slept mid-update still hears how it went.
 */
class AgentHealthState(private val client: BirdsongClient, private val scope: CoroutineScope) {
    val health = mutableStateMapOf<String, AgentHealth>()
    val readErrors = mutableStateMapOf<String, String>()
    val notes = mutableStateMapOf<String, AgentUpdateNote>()

    /** Agents with an update queued or running on the Mac. */
    var running by mutableStateOf<Set<String>>(emptySet())
        private set

    /** Asked for here and not yet acknowledged by the Mac. */
    var starting by mutableStateOf<String?>(null)
        private set

    private val tracker = AgentUpdateTracker()
    private var readJob: Job? = null
    private val subscription = EventSubscription(client, listOf("agent-health", "events"), scope) { event ->
        if (event is RemoteEvent.AgentUpdatesChanged) apply(event.updates)
    }
    val connection = subscription.state

    /** The Mac runs one update at a time. */
    val busy: Boolean get() = starting != null || running.isNotEmpty()
    val reading: Boolean get() = health.size + readErrors.size < SessionAgent.entries.size

    fun start() = subscription.start()

    fun stop() = subscription.stop()

    /** Asks the Mac about each agent at once, so every row fills in as soon as its own CLI answers. */
    fun read() {
        readJob?.cancel()
        health.clear()
        readErrors.clear()
        notes.clear()
        readJob = scope.launch {
            SessionAgent.entries.forEach { agent ->
                launch {
                    try {
                        health[agent.raw] = client.agentHealth(agent.raw)
                    } catch (e: CancellationException) {
                        throw e
                    } catch (e: Exception) {
                        readErrors[agent.raw] = e.message ?: "Couldn't check ${agent.label}."
                    }
                }
            }
        }
    }

    /** Starts the update on the Mac, which answers at once; how it went arrives on the stream. */
    fun update(agent: String) {
        if (busy) return
        starting = agent
        notes.remove(agent)
        scope.launch {
            try {
                val updates = client.startAgentUpdate(agent)
                starting = null
                apply(updates)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                starting = null
                notes[agent] = AgentUpdateNote(ok = false, message = e.message ?: "Couldn't start the update.")
            }
        }
    }

    private fun apply(updates: AgentUpdates) {
        for (result in tracker.apply(updates)) {
            val agent = result.health.agent
            health[agent] = result.health
            readErrors.remove(agent)
            notes[agent] = AgentUpdateNote(result.ok, result.message)
        }
        running = tracker.running
    }
}
