package com.khooeee.birdsong.network

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject

/** Answers or skips the question a session waits on. A null answer skips it. */
class QuestionClient(private val http: BirdsongHttp) {
    suspend fun reply(sessionId: String, requestId: String, content: JsonObject?) {
        val body = buildJsonObject {
            put("requestId", requestId)
            putJsonObject("reply") {
                put("action", if (content == null) "decline" else "accept")
                if (content != null) put("content", content)
            }
        }
        http.send(listOf("sessions", sessionId, "question"), "POST", body)
    }
}
