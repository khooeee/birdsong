package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** One transcript match from Find in History on the Mac. */
@Serializable
data class FindInSessionsHit(
    val sessionId: String,
    val turnId: String,
    val eventId: String,
    val title: String,
    val agent: String,
    val role: String,
    val snippet: String,
    val at: Long,
)
