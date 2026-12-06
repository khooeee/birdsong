package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** What the Mac sends the agent when a snooze ends: [ifPassed] or [ifFailed] for a checks snooze, otherwise [prompt]. */
@Serializable
data class SnoozePrompts(val prompt: String? = null, val ifPassed: String? = null, val ifFailed: String? = null)
