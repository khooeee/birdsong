package com.khooeee.birdsong.model

import kotlinx.serialization.Serializable

/** An earned reset the Mac's account can spend now to restore its usage limits. */
@Serializable
data class UsageResetCredit(
    val id: String,
    val title: String,
    /** Epoch ms when the reset expires. */
    val expiresAt: Double,
)
