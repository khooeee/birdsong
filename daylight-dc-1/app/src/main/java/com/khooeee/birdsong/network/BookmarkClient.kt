package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.SessionBookmarkSnapshot
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

class BookmarkClient(private val http: BirdsongHttp) {
    suspend fun read(sessionId: String): SessionBookmarkSnapshot =
        BirdsongJson.decodeFromString(http.send(listOf("sessions", sessionId, "bookmarks")))

    suspend fun set(sessionId: String, turnId: String, eventId: String, saved: Boolean): SessionBookmarkSnapshot {
        val body = buildJsonObject {
            put("turnId", turnId)
            put("eventId", eventId)
            put("saved", saved)
        }
        return BirdsongJson.decodeFromString(http.send(listOf("sessions", sessionId, "bookmarks"), "PUT", body.toString()))
    }
}
