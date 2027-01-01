package com.khooeee.birdsong.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** A command or monitor the session's agent left running; finished ones stay listed until cleared or the next message. */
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
    val kind: Kind? = null,
    val target: String? = null,
    val webSocket: Boolean? = null,
    val expiresAt: Double? = null,
) {
    @Serializable
    enum class State {
        @SerialName("running") Running,
        @SerialName("completed") Completed,
        @SerialName("failed") Failed,
        @SerialName("stopped") Stopped,
        @SerialName("expired") Expired,
    }

    @Serializable
    enum class Kind {
        @SerialName("monitor") Monitor,
    }

    val isRunning: Boolean get() = state == State.Running
    val displayName: String get() = if (kind == Kind.Monitor) "Watching: $name" else name

    /** "Running · 2m 14s", plus time left for monitors with a time limit. */
    fun statusAt(nowMs: Long): String {
        val label = when (state) {
            State.Running -> "Running"
            State.Completed -> "Finished"
            State.Failed -> "Failed"
            State.Stopped -> "Stopped"
            State.Expired -> "Time limit reached"
        }
        val endMs = endedAt?.toLong() ?: nowMs
        val elapsed = "$label · ${formatDuration(endMs - startedAt.toLong())}"
        val deadline = expiresAt?.toLong() ?: return elapsed
        if (state != State.Running) return elapsed
        return "$elapsed · ${formatDuration(deadline - nowMs)} left"
    }

    private fun formatDuration(ms: Long): String {
        val seconds = maxOf(0L, ms / 1000L)
        return when {
            seconds < 60 -> "${seconds}s"
            seconds < 3600 -> "${seconds / 60}m ${seconds % 60}s"
            else -> "${seconds / 3600}h ${(seconds % 3600) / 60}m"
        }
    }
}
