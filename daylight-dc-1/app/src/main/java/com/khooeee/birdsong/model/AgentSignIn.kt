package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** Whether an agent's CLI is signed in on the Mac, as its own status command reports it. */
@Serializable
data class AgentSignIn(
    /** "signedIn", "signedOut", or "unknown" when the CLI has no status command or the check failed. */
    val state: String,
    /** E.g. the account, or why the check failed. */
    val detail: String? = null,
    /** Epoch ms by which the login ends and must be renewed; using the agent doesn't extend it. Only Claude Code reports it. */
    val endsAt: Double? = null,
    /** Epoch ms from which the login could end, when the CLI gives a range. */
    val endsFrom: Double? = null,
    /** "renews" when the agent renews the login itself, "never" when it doesn't expire, or null when unknown. */
    val expiry: String? = null,
)
