package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** One agent's usage and limits, read on the Mac on request; a failed read keeps the agent with `error`. */
@Serializable
data class AgentUsage(
    val agent: String,
    val name: String,
    val plan: String? = null,
    /** The CLI's login, as its own status command reports it; null when it has none or the check failed. */
    val signIn: AgentSignIn? = null,
    val meters: List<UsageMeter> = emptyList(),
    /** Usage that is not a limit, or where the limits live instead. */
    val notes: List<String> = emptyList(),
    /** Earned resets that can be spent now. Only Codex reports them. */
    val resetCredits: List<UsageResetCredit>? = null,
    /** Link to the provider's usage settings. */
    val page: UsagePage? = null,
    val error: String? = null,
)
