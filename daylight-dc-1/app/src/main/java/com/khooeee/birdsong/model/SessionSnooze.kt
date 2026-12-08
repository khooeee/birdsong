package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/**
 * One of a session's pending snoozes: a time, a GitHub PR watch or another session, and what the Mac sends the agent
 * when it ends.
 */
@Serializable
data class SessionSnooze(
    val id: String,
    /** A timed snooze's end, in epoch milliseconds. */
    val until: Double? = null,
    val pullRequest: PullRequestSnooze? = null,
    /** Absent from an older Mac app. */
    val afterSession: SessionFinishSnooze? = null,
    val prompt: String? = null,
)
