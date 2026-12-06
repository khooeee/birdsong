package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

@Serializable
data class PullRequestSnooze(val url: String, val condition: String = "checks") {
    val waitsForApproval: Boolean get() = condition == "approval"
}
