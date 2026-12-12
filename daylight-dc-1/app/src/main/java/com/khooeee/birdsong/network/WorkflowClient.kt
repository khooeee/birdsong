package com.khooeee.birdsong.network

import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

class WorkflowClient(private val http: BirdsongHttp) {
    enum class Action { Retry, Skip, Stop }

    suspend fun names(): List<String> = http.sendJson(listOf("workflows"))

    suspend fun control(sessionId: String, actionId: String, action: Action) {
        val body = buildJsonObject {
            put("action", action.name.lowercase())
            put("actionId", actionId)
        }
        http.send(listOf("sessions", sessionId, "workflow"), "POST", body)
    }
}
