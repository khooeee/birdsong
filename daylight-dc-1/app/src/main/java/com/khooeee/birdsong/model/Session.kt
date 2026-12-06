package com.khooeee.birdsong.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonNames

/** One desktop session as the rail lists it. */
@Serializable
data class Session(
    val id: String,
    val title: String,
    val agent: String,
    val cwd: String = "",
    /** Roots of the session's Files view; absent from an older Mac app. */
    val workingFolders: List<WorkingFolder>? = null,
    val status: Status = Status.Idle,
    val error: String? = null,
    val createdAt: Double = 0.0,
    /** When a quota retry continues the session, in epoch milliseconds. */
    val resumeAt: Double? = null,
    /** When a snoozed session returns to the pinned rail, in epoch milliseconds. */
    val snoozedUntil: Double? = null,
    val snoozedPullRequest: PullRequestSnooze? = null,
    /** Sent to the agent when the snooze ends; absent when there are none, or from an older Mac app. */
    val snoozePrompts: SnoozePrompts? = null,
    /** Quitting interrupted this session mid-turn. Sending a prompt clears it. */
    @JsonNames("paused", "stopped")
    val interrupted: Boolean? = null,
    val modelConfig: SessionModelConfig? = null,
    /** Context window tokens; absent until the agent reports them, or from an older Mac app. */
    val usage: SessionUsage? = null,
    /** A turn finished while the session was off screen; absent from an older Mac app. */
    val unread: Boolean? = null,
    /** The Home session, pinned above the others. Absent from an older Mac app. */
    val home: Boolean? = null,
    /** False when the agent can't fork; absent until one of its kind connects, or from an older Mac app. */
    val supportsFork: Boolean? = null,
    /** The agent's predicted next prompt; absent when it has none, or from an older Mac app. */
    val promptSuggestion: PromptSuggestion? = null,
    val agentSessionId: String? = null,
    /** Absent when Plan mode isn't offered or the Mac predates remote planning. */
    val planActive: Boolean? = null,
) {
    @Serializable
    enum class Status {
        @SerialName("idle") Idle,
        @SerialName("connecting") Connecting,
        @SerialName("ready") Ready,
        @SerialName("running") Running,
        @SerialName("error") Error,
    }

    val isWorking: Boolean get() = status == Status.Running || status == Status.Connecting
    val isUnread: Boolean get() = unread == true
    val isHome: Boolean get() = home == true
    val isSnoozed: Boolean get() = snoozedUntil != null || snoozedPullRequest != null

    /** The title's first line, for headers and alerts. */
    val firstLine: String get() = title.lineSequence().firstOrNull { it.isNotBlank() } ?: title
}
