package com.khooeee.birdsong.network

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.add
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.putJsonArray

/** Edits the tags the rail filters sessions by. */
class TagClient(private val http: BirdsongHttp) {
    @Serializable
    private data class Reply(val tags: List<String>)

    /** Replaces a session's tags and returns them as the Mac saved them. */
    suspend fun replace(sessionId: String, tags: List<String>): List<String> {
        val body = buildJsonObject { putJsonArray("tags") { tags.forEach { add(it) } } }
        return http.sendJson<Reply>(listOf("sessions", sessionId, "tags"), "POST", body).tags
    }
}
