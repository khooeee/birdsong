package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** How one agent CLI update went, the agent's health read again afterwards, and the revision it finished at. */
@Serializable
data class FinishedAgentUpdate(
    val ok: Boolean,
    /** E.g. "Updated 2.1.3 → 2.1.4", "Already up to date", or the end of the error output. */
    val message: String,
    val health: AgentHealth,
    val revision: Long,
)
