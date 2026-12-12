package com.khooeee.birdsong.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * A session's snooze and what the Mac sends the agent when it ends.
 * `kind` names the trigger; only its fields are set.
 */
@Serializable
data class SessionSnooze(
    val kind: Kind = Kind.Time,
    /** A timed snooze's end, in epoch milliseconds. */
    val until: Double? = null,
    val url: String? = null,
    val condition: String? = null,
    val label: String? = null,
    val sessionId: String? = null,
    val title: String? = null,
    val group: String? = null,
    val prompt: String? = null,
) {
    @Serializable
    enum class Kind {
        @SerialName("time") Time,
        @SerialName("pullRequest") PullRequest,
        @SerialName("session") Session,
        @SerialName("manual") Manual,
    }

    val pullRequest: PullRequestSnooze?
        get() = url?.takeIf { kind == Kind.PullRequest }?.let { PullRequestSnooze(it, condition ?: "checks", label) }

    val afterSession: SessionFinishSnooze?
        get() = sessionId?.takeIf { kind == Kind.Session }?.let { SessionFinishSnooze(it, title.orEmpty()) }
}
