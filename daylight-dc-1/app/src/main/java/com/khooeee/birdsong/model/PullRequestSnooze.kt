package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** `condition` is "checks", "approval", "merge" (merged or closed) or "commitStatus"; an older Mac app only watched checks. */
@Serializable
data class PullRequestSnooze(val url: String, val condition: String = "checks")
