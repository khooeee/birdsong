package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** Where an agent shows its own usage. */
@Serializable
data class UsagePage(
    val url: String,
    val label: String? = null,
    /** How to reach the numbers once the page is open. */
    val hint: String? = null,
)
