package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** `condition` is the snooze type's key. An older Mac app only watched checks. `label` is the Mac's display text. */
@Serializable
data class PullRequestSnooze(val url: String, val condition: String = "checks", val label: String? = null)
