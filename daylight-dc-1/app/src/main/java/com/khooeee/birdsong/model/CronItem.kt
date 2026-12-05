package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** One scheduled session from the Mac's crons.json. */
@Serializable
data class CronItem(
    val agent: String,
    val cron: String,
    val cwd: String,
    val enabled: Boolean? = null,
    val pin: Boolean? = null,
    val prompt: String,
    val title: String? = null,
) {
    val isEnabled: Boolean get() = enabled == true
    val isPinned: Boolean get() = pin == true
    val displayTitle: String get() = title ?: "Untitled cron"
    val agentLabel: String get() = SessionAgent.labelFor(agent)
}

/** GET /crons: the whole list, its write revision, and any problems reading crons.json. */
@Serializable
data class CronsSnapshot(
    val crons: List<CronItem> = emptyList(),
    val revision: String = "",
    val errors: List<String> = emptyList(),
)
