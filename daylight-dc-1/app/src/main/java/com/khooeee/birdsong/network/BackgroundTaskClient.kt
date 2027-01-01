package com.khooeee.birdsong.network

import kotlinx.serialization.Serializable

/** Reads a background task's output, asks its agent to stop it, or clears finished ones. */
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

    /** Removes one finished background task, or all finished ones when [taskId] is null. */
    suspend fun clear(sessionId: String, taskId: String? = null) {
        val path = if (taskId != null) {
            listOf("sessions", sessionId, "background-tasks", taskId)
        } else {
            listOf("sessions", sessionId, "background-tasks")
        }
        http.send(path, "DELETE")
    }
}
