package com.khooeee.birdsong.network

import com.khooeee.birdsong.model.ComposerDraft
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

class DraftClient(private val http: BirdsongHttp) {
    suspend fun save(sessionId: String, text: String): ComposerDraft {
        val body = buildJsonObject { put("text", text) }
        return BirdsongJson.decodeFromString(http.send(listOf("sessions", sessionId, "draft"), "PUT", body.toString()))
    }
}
