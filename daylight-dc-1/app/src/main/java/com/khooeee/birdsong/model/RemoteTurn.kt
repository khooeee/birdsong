package com.khooeee.birdsong.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** One prompt, any mid-turn steering messages, and its reply, trimmed by the desktop for a phone or tablet. */
@Serializable
data class RemoteTurn(
    val id: String,
    val at: Double = 0.0,
    val status: Status = Status.Complete,
    val user: String = "",
    /** The agent began this turn itself, so there is no prompt to show. */
    val agentStarted: Boolean? = null,
    val queued: Boolean? = null,
    val assistant: String? = null,
    /** Mid-turn steering messages, in order. Empty when the turn has none. */
    val steers: List<String> = emptyList(),
    val steerEventIds: List<String> = emptyList(),
    val userEventId: String? = null,
    val assistantEventId: String? = null,
    /** "Thinking" for the whole running turn. The transcript shimmers it instead of showing tool titles. */
    val activity: String? = null,
    /** Saved image names a turn's tools returned, aggregated like the reply on desktop; fetch bytes from `GET /images/:name`. */
    val imageNames: List<String>? = null,
    val plan: Plan? = null,
    /** Shell commands, voice turns and Continue with dividers do not supersede an agent's plan. */
    val nonAgent: Boolean? = null,
    /** Continue with moved the session to another agent here; [user] names it and Turn Details shows the brief. */
    val handoff: Boolean? = null,
) {
    @Serializable
    data class Plan(val eventId: String, val agentSessionId: String)

    @Serializable
    enum class Status {
        @SerialName("running") Running,
        @SerialName("complete") Complete,
        @SerialName("stopped") Stopped,
    }
}
