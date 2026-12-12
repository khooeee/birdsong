package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** The Mac owns the run. A delegated step's sessionId is only for opening that transcript. */
@Serializable
data class WorkflowProgress(
    val name: String,
    val step: Int,
    val steps: Int,
    val label: String,
    val round: Int? = null,
    val rounds: Int? = null,
    val status: String,
    val actionId: String? = null,
    val requiresApproval: Boolean = false,
    val error: String? = null,
    val sessionId: String? = null,
    val done: List<Done>,
) {
    @Serializable
    data class Done(
        val label: String,
        val outcome: String? = null,
        val round: Int? = null,
        val skipped: Boolean = false,
    ) {
        val summary: String get() {
            val result = if (skipped) "Skipped" else outcome ?: "Done"
            return listOfNotNull(label, round?.let { "Round $it" }, result).joinToString(" · ")
        }
    }

    val canRetry: Boolean get() = status == "waiting" || status == "paused"

    val position: String get() = buildString {
        append("Step $step of $steps")
        if (round != null && rounds != null) append(" · Round $round of $rounds")
    }

    val statusLabel: String get() = when (status) {
        "working" -> "Working"
        "waiting" -> "Step not finished"
        "snoozed" -> "Snoozed"
        "paused" -> "Paused"
        "approval" -> "Waiting for approval"
        else -> status
    }
}
