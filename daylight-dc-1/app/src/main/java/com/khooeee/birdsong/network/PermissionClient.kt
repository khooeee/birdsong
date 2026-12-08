package com.khooeee.birdsong.network

import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** Answers the tool call a session waits on while the Mac asks before agents act. */
class PermissionClient(private val http: BirdsongHttp) {
    suspend fun answer(sessionId: String, requestId: String, optionId: String) {
        val body = buildJsonObject {
            put("requestId", requestId)
            put("optionId", optionId)
        }
        http.send(listOf("sessions", sessionId, "permission"), "POST", body)
    }
}
