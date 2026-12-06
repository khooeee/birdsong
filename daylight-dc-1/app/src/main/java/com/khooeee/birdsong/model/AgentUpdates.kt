package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** Agent CLI updates on the Mac: which are queued or running, and how each agent's last one went. */
@Serializable
data class AgentUpdates(
    /** Grows with every change, across restarts too, so older copies can be dropped and missed results spotted. */
    val revision: Long,
    /** Agents with an update queued or running. */
    val running: List<String> = emptyList(),
    /** Each agent's latest finished update since Birdsong launched. */
    val results: List<FinishedAgentUpdate> = emptyList(),
)
