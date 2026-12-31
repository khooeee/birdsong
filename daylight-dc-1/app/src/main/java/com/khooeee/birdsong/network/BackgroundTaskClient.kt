package com.khooeee.birdsong.network

import kotlinx.serialization.Serializable

/** Reads a background task's output, or asks its agent to stop it. */
class BackgroundTaskClient(private val http: BirdsongHttp) {
    @Serializable
    private data class OutputReply(val output: String)

    /** The end of what a background task has printed so far. */
    suspend fun output(sessionId: String, taskId: String): String =
        http.sendJson<OutputReply>(listOf("sessions", sessionId, "background-tasks", taskId)).output

    /** Fails when the task has already ended or its agent didn't stop it. */
    suspend fun stop(sessionId: String, taskId: String) {
        http.send(listOf("sessions", sessionId, "background-tasks", taskId, "stop"), "POST")
    }
}
