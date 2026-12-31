package com.khooeee.birdsong.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** A command the session's agent left running; finished ones stay listed until the next message. */
@Serializable
data class BackgroundTask(
    val id: String,
    val name: String,
    val state: State,
    val startedAt: Double,
    val endedAt: Double? = null,
    /** The agent can stop it. */
    val canStop: Boolean,
    val hasOutput: Boolean,
) {
    @Serializable
    enum class State {
        @SerialName("running") Running,
        @SerialName("completed") Completed,
        @SerialName("failed") Failed,
        @SerialName("stopped") Stopped,
    }

    val isRunning: Boolean get() = state == State.Running

    /** "Running · 2m 14s", as of [nowMs]. */
    fun statusAt(nowMs: Long): String {
        val label = when (state) {
            State.Running -> "Running"
            State.Completed -> "Finished"
            State.Failed -> "Failed"
            State.Stopped -> "Stopped"
        }
        val endMs = endedAt?.toLong() ?: nowMs
        val seconds = maxOf(0L, (endMs - startedAt.toLong()) / 1000L)
        val ran = when {
            seconds < 60 -> "${seconds}s"
            seconds < 3600 -> "${seconds / 60}m ${seconds % 60}s"
            else -> "${seconds / 3600}h ${(seconds % 3600) / 60}m"
        }
        return "$label · $ran"
    }
}
