package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

@Serializable
data class MessageBookmark(
    val turnId: String,
    val eventId: String,
    val role: String,
    val preview: String,
    val at: Double,
)
