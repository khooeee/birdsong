package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** One scheduled prompt from the Mac's crons.json: it starts a new session, or goes to Home when `target` is "home". */
@Serializable
data class CronItem(
    /** "new" or "home"; absent means "new". */
    val target: String? = null,
    /** Absent for Home crons, which use Home's agent. */
    val agent: String? = null,
    val cron: String,
    /** Absent for Home crons, which use Home's folder. */
    val cwd: String? = null,
    val enabled: Boolean? = null,
    val pin: Boolean? = null,
    val prompt: String,
    val title: String? = null,
) {
    val isHome: Boolean get() = target == "home"
    val isEnabled: Boolean get() = enabled == true
    val isPinned: Boolean get() = !isHome && pin == true
    /** The title, or else the prompt's first line. */
    val displayTitle: String
        get() = title?.takeIf { it.isNotBlank() }
            ?: prompt.lineSequence().firstOrNull { it.isNotBlank() }?.trim()
            ?: "Untitled cron"
    /** "→ Home" for Home crons, otherwise the agent's name. */
    val destinationLabel: String get() = if (isHome) "→ Home" else agent?.let { SessionAgent.labelFor(it) } ?: ""
}

/** GET /crons: the whole list, its write revision, and any problems reading crons.json. */
@Serializable
data class CronsSnapshot(
    val crons: List<CronItem> = emptyList(),
    val revision: String = "",
    val errors: List<String> = emptyList(),
)
