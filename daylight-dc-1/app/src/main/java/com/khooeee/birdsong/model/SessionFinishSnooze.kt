package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** A watch on another session that ends when that session finishes its work. */
@Serializable
data class SessionFinishSnooze(
    val sessionId: String,
    /** The watched session's title, first line only. */
    val title: String,
)
